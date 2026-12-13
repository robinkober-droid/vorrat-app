import { ING, RECIPES } from './recipes.js';
import { fetchMeals, classify, matchesCategory } from './mealdb.js';
// Vorrat – private Bestandsliste für Lebensmittel & Haushalt
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const PLACES = ['Kühlschrank', 'Tiefkühler', 'Vorratsschrank', 'Gewürze', 'Getränke', 'Bad', 'Putzschrank', 'Sonstiges'];
const UNITS = ['Stück', 'Packung', 'Flasche', 'Dose', 'Glas', 'g', 'kg', 'ml', 'l'];
const CATS = { food: 'Lebensmittel', home: 'Haushalt' };
const NUTRI = { a: '#038141', b: '#85bb2f', c: '#e5a000', d: '#ee8100', e: '#e63e11' };

// ---------- Speicher ----------
const KEY = 'vorrat.v1';
const load = () => {
  try { return { items: [], shop: [], settings: {}, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
  catch { return { items: [], shop: [], settings: {} }; }
};
let db = load();
if (db.settings.apiKey) { delete db.settings.apiKey; localStorage.setItem(KEY, JSON.stringify(db)); } // alter Claude-Key wird nicht mehr gebraucht
const save = () => { localStorage.setItem(KEY, JSON.stringify(db)); render(); };

// ---------- UI-Helfer ----------
const toast = (msg) => {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200);
};
const status = (html, err = false) => { const s = $('#addStatus'); s.innerHTML = html; s.classList.toggle('err', err); };
const openSheet = (html) => { $('#sheet').innerHTML = html; $('#sheetWrap').hidden = false; };
const closeSheet = () => { $('#sheetWrap').hidden = true; $('#sheet').innerHTML = ''; };
$('#sheetWrap').addEventListener('click', (e) => { if (e.target.id === 'sheetWrap') closeSheet(); });

let view = 'stock';
let anim = true; // nur bei Ansichtswechsel einblenden
let bumpId = null;
const rise = (i) => anim ? ` rise" style="--i:${Math.min(i, 12)}` : '';
const show = (v) => {
  view = v;
  document.querySelectorAll('.view').forEach((s) => s.classList.toggle('active', s.id === 'v-' + v));
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
  $('#title').textContent = { stock: 'Vorrat', add: 'Hinzufügen', recipes: 'Rezepte', shop: 'Einkaufsliste' }[v];
  window.scrollTo(0, 0);
  anim = true; render();
};
document.querySelectorAll('#tabs button').forEach((b) => b.addEventListener('click', () => (b.dataset.v === 'add' ? startScan() : show(b.dataset.v))));

// ---------- Datumslogik ----------
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const daysLeft = (iso) => {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round((new Date(y, m - 1, d) - today()) / 864e5);
};
const expTag = (it) => {
  const d = daysLeft(it.expiry);
  if (d === null) return '';
  if (d < 0) return '<span class="tag exp">abgelaufen</span>';
  if (d <= 3) return `<span class="tag soon">${d === 0 ? 'heute' : d + ' T'}</span>`;
  return '';
};
const isLow = (it) => it.min > 0 && it.qty <= it.min;

// ---------- Render ----------
let cat = 'all';
const render = () => {
  renderStats(); renderStock(); renderShop(); renderRecipes(); anim = false;
  if (bumpId) { document.querySelector(`.item[data-id="${CSS.escape(bumpId)}"] output`)?.classList.add('bump'); bumpId = null; }
};

const renderStats = () => {
  const n = db.items.filter((i) => i.qty > 0).length;
  const soon = db.items.filter((i) => i.qty > 0 && daysLeft(i.expiry) !== null && daysLeft(i.expiry) <= 3).length;
  const open = shopEntries().filter((s) => !s.done).length;
  $('#stats').innerHTML = `
    <div class="shell${rise(0)}"><div class="core"><span>Im Vorrat</span><b>${n}</b><span>${n === 1 ? 'Artikel' : 'Artikel'} zu Hause</span></div></div>
    <div class="shell ${soon ? 'hot' : ''}${rise(1)}"><div class="core"><b>${soon}</b><span>läuft bald ab</span></div></div>
    <div class="shell${rise(2)}"><div class="core"><b>${open}</b><span>auf der Liste</span></div></div>`;
  $('#shopBadge').textContent = open || '';
};

const thumb = (it) => it.image
  ? `<img class="thumb" src="${esc(it.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">`
  : `<div class="thumb">${esc((it.name || '?')[0].toUpperCase())}</div>`;

const renderStock = () => {
  const chips = [['all', 'Alle'], ['food', 'Lebensmittel'], ['home', 'Haushalt'], ['soon', 'Läuft ab'], ['low', 'Fast leer']];
  $('#catChips').innerHTML = chips.map(([k, l]) => `<button data-c="${k}" class="${cat === k ? 'on' : ''}">${l}</button>`).join('');
  const q = $('#q').value.trim().toLowerCase();
  let list = db.items.filter((i) => (!q || (i.name + ' ' + (i.brand || '')).toLowerCase().includes(q)));
  if (cat === 'food' || cat === 'home') list = list.filter((i) => i.cat === cat);
  if (cat === 'soon') list = list.filter((i) => daysLeft(i.expiry) !== null && daysLeft(i.expiry) <= 7);
  if (cat === 'low') list = list.filter(isLow);

  if (!db.items.length) {
    $('#stockList').innerHTML = `<div class="empty${rise(0)}"><b>Noch leer hier.</b>Tippe unten auf <strong>Hinzufügen</strong> und scanne deinen ersten Barcode.</div>`;
    return;
  }
  if (!list.length) { $('#stockList').innerHTML = `<div class="empty${rise(0)}">Nichts gefunden.</div>`; return; }

  const groups = {}; let k = 3;
  list.sort((a, b) => a.name.localeCompare(b.name, 'de')).forEach((i) => (groups[i.place] ||= []).push(i));
  $('#stockList').innerHTML = PLACES.concat(Object.keys(groups).filter((p) => !PLACES.includes(p)))
    .filter((p) => groups[p])
    .map((p) => `<h2 class="${rise(k++).trim()}">${esc(p)} <small>${groups[p].length}</small></h2>` + groups[p].map((i) => `
      <div class="item shell${rise(k++)}" data-id="${esc(i.id)}"><div class="core">
        ${thumb(i)}
        <div class="meta" data-act="edit">
          <b>${esc(i.name)}</b>
          <small>${esc(i.brand || CATS[i.cat])}${i.size ? ' · ' + esc(i.size) : ''}</small>
          ${expTag(i) || isLow(i) ? `<div class="tags">${expTag(i)}${isLow(i) ? '<span class="tag low">fast leer</span>' : ''}</div>` : ''}
        </div>
        <div class="qty">
          <button data-act="dec" aria-label="weniger"><svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg></button>
          <output>${esc(i.qty)}</output>
          <button data-act="inc" aria-label="mehr"><svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg></button>
        </div>
      </div></div>`).join('')).join('');
};

$('#catChips').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { cat = b.dataset.c; renderStock(); } });
$('#q').addEventListener('input', renderStock);
$('#stockList').addEventListener('click', (e) => {
  const row = e.target.closest('.item'); const act = e.target.closest('[data-act]')?.dataset.act;
  if (!row || !act) return;
  const it = db.items.find((i) => i.id === row.dataset.id);
  if (act === 'inc') { it.qty++; bumpId = it.id; save(); }
  if (act === 'dec') {
    it.qty = Math.max(0, it.qty - 1); bumpId = it.id;
    if (it.qty === 0) {
      addToShop(it.name, it.id, true);
      toast(`${it.name} aufgebraucht → Einkaufsliste`);
    }
    save();
  }
  if (act === 'edit') itemForm(it);
});

// ---------- Einkaufsliste ----------
const shopEntries = () => {
  const auto = db.items.filter((i) => isLow(i) && !db.shop.some((s) => s.itemId === i.id))
    .map((i) => ({ id: 'auto-' + i.id, name: i.name, itemId: i.id, auto: true }));
  return [...db.shop, ...auto];
};
const addToShop = (name, itemId = null, silent = false) => {
  if (db.shop.some((s) => !s.done && (itemId ? s.itemId === itemId : s.name.toLowerCase() === name.toLowerCase()))) return;
  db.shop.push({ id: uid(), name, itemId, done: false });
  if (!silent) toast(`${name} steht auf der Liste`);
};
const renderShop = () => {
  const list = shopEntries();
  if (!list.length) { $('#shopList').innerHTML = `<div class="empty${rise(0)}"><b>Alles da.</b>Was aufgebraucht ist oder unter den Mindestbestand fällt, landet automatisch hier.</div>`; return; }
  list.sort((a, b) => a.done - b.done);
  const done = list.filter((s) => s.done).length; let n = 0;
  $('#shopList').innerHTML = list.map((s) => {
    const it = s.itemId && db.items.find((i) => i.id === s.itemId);
    return `<div class="shop shell ${s.done ? 'done' : ''}${rise(n++)}" data-id="${esc(s.id)}"><div class="core">
      <input type="checkbox" class="check" ${s.done ? 'checked' : ''} aria-label="erledigt">
      <div class="meta"><b>${esc(s.name)}</b><small>${it ? `Bestand: ${it.qty}${s.auto ? ' · unter Mindestbestand' : ''}` : 'frei eingetragen'}</small></div>
      <button class="x" aria-label="entfernen"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div></div>`;
  }).join('') + (done ? `<div class="btns"><button class="pill" id="shopDone">Abgehakte einräumen (${done})<span class="ico"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></button></div>
    <p class="note">Erhöht den Bestand verknüpfter Artikel um 1 und leert die abgehakten Einträge.</p>` : '');
};
$('#shopForm').addEventListener('submit', (e) => {
  e.preventDefault(); const v = $('#shopQ').value.trim(); if (!v) return;
  const it = db.items.find((i) => i.name.toLowerCase() === v.toLowerCase());
  addToShop(v, it?.id); $('#shopQ').value = ''; save();
});
$('#shopList').addEventListener('click', (e) => {
  if (e.target.id === 'shopDone') {
    db.shop.filter((s) => s.done).forEach((s) => { const it = db.items.find((i) => i.id === s.itemId); if (it) it.qty++; });
    db.shop = db.shop.filter((s) => !s.done); toast('Eingeräumt'); save(); return;
  }
  const row = e.target.closest('.shop'); if (!row) return;
  const id = row.dataset.id;
  if (id.startsWith('auto-')) { // Auto-Eintrag erst materialisieren
    const itemId = id.slice(5); const it = db.items.find((i) => i.id === itemId);
    db.shop.push({ id: uid(), name: it.name, itemId, done: false });
    if (e.target.closest('.x')) it.min = 0; else db.shop.at(-1).done = true;
    save(); return;
  }
  const s = db.shop.find((x) => x.id === id);
  if (e.target.closest('.x')) db.shop = db.shop.filter((x) => x.id !== id);
  else if (e.target.type === 'checkbox') s.done = e.target.checked;
  save();
});

// ---------- Produktdaten: Open Food Facts & Co. ----------
const SOURCES = [
  { host: 'world.openfoodfacts.org', cat: 'food' },
  { host: 'world.openproductsfacts.org', cat: 'home' },
  { host: 'world.openbeautyfacts.org', cat: 'home' },
];
const FIELDS = 'code,product_name,product_name_de,generic_name_de,brands,quantity,image_front_small_url,image_url,nutriscore_grade,nutriments,categories_tags,ingredients_text_de';

const normalize = (p, src) => ({
  barcode: p.code || '',
  name: p.product_name_de || p.product_name || p.generic_name_de || '',
  brand: (p.brands || '').split(',')[0].trim(),
  size: p.quantity || '',
  image: p.image_front_small_url || p.image_url || '',
  nutriscore: (p.nutriscore_grade || '').length === 1 ? p.nutriscore_grade : '',
  nutriments: p.nutriments ? pick(p.nutriments, ['energy-kcal_100g', 'fat_100g', 'saturated-fat_100g', 'carbohydrates_100g', 'sugars_100g', 'proteins_100g', 'salt_100g', 'fiber_100g']) : null,
  cat: src.cat,
  source: src.host,
  categories: cats(p.categories_tags),
});
const cats = (tags) => (tags || []).filter((t) => t.startsWith('en:')).slice(-12);
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));

const lookupBarcode = async (code) => {
  for (const src of SOURCES) {
    try {
      const r = await fetch(`https://${src.host}/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}&lc=de`);
      if (!r.ok) continue;
      const j = await r.json();
      if (j.status === 1 && j.product) return normalize({ code, ...j.product }, src);
    } catch { /* nächste Quelle */ }
  }
  return null;
};

const searchByName = async (terms) => {
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(terms)}&search_simple=1&action=process&json=1&page_size=15&lc=de&cc=de&fields=${FIELDS}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error('Suche fehlgeschlagen (' + r.status + ')');
  const j = await r.json();
  return (j.products || []).map((p) => normalize(p, SOURCES[0])).filter((p) => p.name);
};

const showResults = (list, fallbackName = '') => {
  const manual = `<button class="result shell" data-i="-1"><div class="core"><div class="thumb">+</div><div class="meta"><b>${fallbackName ? `„${esc(fallbackName)}“ selbst anlegen` : 'Manuell anlegen'}</b><small>Ohne Produktdaten aus dem Netz</small></div></div></button>`;
  $('#results').innerHTML = list.map((p, i) => `
    <button class="result shell${rise(i)}" data-i="${i}"><div class="core">${thumb(p)}
      <div class="meta"><b>${esc(p.name)}</b><small>${p.nutriscore ? `<span class="nutri" style="background:${NUTRI[p.nutriscore]}">${p.nutriscore.toUpperCase()}</span>` : ''}${esc([p.brand, p.size].filter(Boolean).join(' · '))}</small></div>
    </div></button>`).join('') + manual;
  $('#results').onclick = (e) => {
    const b = e.target.closest('.result'); if (!b) return;
    const i = Number(b.dataset.i);
    addProduct(i >= 0 ? list[i] : { name: fallbackName, cat: 'food' });
  };
};

$('#searchForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const q = $('#nameQ').value.trim(); if (!q) return;
  $('#nameQ').blur();
  status('<span class="spin"></span>Suche im Netz …'); $('#results').innerHTML = '';
  try {
    const list = await searchByName(q);
    status(list.length ? `${list.length} Treffer für „${esc(q)}“` : `Keine Treffer für „${esc(q)}“. Du kannst den Artikel trotzdem anlegen.`);
    showResults(list, q);
  } catch (err) { status(esc(err.message) + ' – Internet da?', true); showResults([], q); }
});

const handleBarcode = async (code) => {
  show('add'); $('#results').innerHTML = '';
  const existing = db.items.find((i) => i.barcode === code);
  if (existing) { existing.qty++; save(); toast(`${existing.name}: jetzt ${existing.qty} Stück`); status(`Bekannter Artikel – Bestand erhöht.`); return; }
  status(`<span class="spin"></span>Barcode ${esc(code)} wird nachgeschlagen …`);
  const p = await lookupBarcode(code);
  if (p) { status(''); addProduct(p); }
  else { status(`Barcode ${esc(code)} ist in keiner offenen Datenbank. Lege ihn kurz selbst an.`); addProduct({ barcode: code, name: '', cat: 'food' }); }
};

// ---------- Formular ----------
const addProduct = (p) => {
  const same = p.barcode && db.items.find((i) => i.barcode === p.barcode);
  if (same) { same.qty++; save(); toast(`${same.name}: jetzt ${same.qty}`); return; }
  itemForm({ id: null, qty: 1, min: 0, unit: 'Stück', place: p.cat === 'home' ? 'Putzschrank' : 'Vorratsschrank', expiry: '', ...p });
};

const itemForm = (it) => {
  const isNew = !it.id;
  openSheet(`
    <form id="itemForm">
      <div class="prodhead">${it.image ? `<img src="${esc(it.image)}" alt="" referrerpolicy="no-referrer">` : ''}
        <h3>${isNew ? 'Neuer Artikel' : 'Artikel bearbeiten'}</h3></div>
      <label for="f-name">Name</label><input id="f-name" required value="${esc(it.name)}" placeholder="z. B. Vollmilch 3,5 %">
      <div class="row">
        <div><label for="f-brand">Marke</label><input id="f-brand" value="${esc(it.brand)}"></div>
        <div><label for="f-size">Packungsgröße</label><input id="f-size" value="${esc(it.size)}" placeholder="1 l"></div>
      </div>
      <label>Art</label>
      <div class="seg" id="f-cat">${Object.entries(CATS).map(([k, l]) => `<button type="button" data-k="${k}" class="${it.cat === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="row">
        <div><label for="f-qty">Anzahl</label><input id="f-qty" type="number" inputmode="numeric" min="0" step="1" value="${esc(it.qty)}"></div>
        <div><label for="f-unit">Einheit</label><select id="f-unit">${UNITS.map((u) => `<option ${u === it.unit ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
      </div>
      <div class="row">
        <div><label for="f-place">Ort</label><select id="f-place">${PLACES.map((p) => `<option ${p === it.place ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
        <div><label for="f-min">Mindestbestand</label><input id="f-min" type="number" inputmode="numeric" min="0" value="${esc(it.min)}"></div>
      </div>
      <label for="f-exp">Haltbar bis (optional)</label><input id="f-exp" type="date" value="${esc(it.expiry)}">
      ${it.barcode ? `<p class="note">Barcode ${esc(it.barcode)}${it.source ? ' · Daten: ' + esc(it.source) : ''}</p>` : ''}
      <div class="btns">
        ${isNew ? '' : '<button type="button" class="pill danger" id="f-del">Löschen</button>'}
        <button type="button" class="pill ghost" id="f-cancel">Abbrechen</button>
        <button class="pill">${isNew ? 'In den Bestand' : 'Speichern'}<span class="ico"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></button>
      </div>
    </form>`);
  let c = it.cat || 'food';
  $('#f-cat').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; c = b.dataset.k; $('#f-cat').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); };
  $('#f-cancel').onclick = closeSheet;
  if (!isNew) $('#f-del').onclick = () => { db.items = db.items.filter((i) => i.id !== it.id); db.shop = db.shop.filter((s) => s.itemId !== it.id); closeSheet(); save(); toast('Gelöscht'); };
  $('#itemForm').onsubmit = (e) => {
    e.preventDefault();
    const data = {
      ...it,
      name: $('#f-name').value.trim(), brand: $('#f-brand').value.trim(), size: $('#f-size').value.trim(), cat: c,
      qty: Math.max(0, parseInt($('#f-qty').value, 10) || 0), unit: $('#f-unit').value, place: $('#f-place').value,
      min: Math.max(0, parseInt($('#f-min').value, 10) || 0), expiry: $('#f-exp').value,
    };
    if (isNew) { data.id = uid(); data.added = new Date().toISOString(); db.items.push(data); }
    else Object.assign(db.items.find((i) => i.id === it.id), data);
    closeSheet(); save(); toast(isNew ? `${data.name} ist im Bestand` : 'Gespeichert');
    if (isNew) { $('#results').innerHTML = ''; status(''); $('#nameQ').value = ''; show('stock'); }
  };
};

// ---------- Barcode-Scanner ----------
let stream = null, scanning = false;
const getDetector = async () => {
  const formats = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'];
  if ('BarcodeDetector' in window) {
    try { const ok = await window.BarcodeDetector.getSupportedFormats(); if (ok.includes('ean_13')) return new window.BarcodeDetector({ formats }); } catch { /* Polyfill */ }
  }
  const { BarcodeDetector } = await import('https://cdn.jsdelivr.net/npm/barcode-detector@3.2.6/dist/es/ponyfill.js/+esm');
  return new BarcodeDetector({ formats });
};
const stopScan = () => { scanning = false; stream?.getTracks().forEach((t) => t.stop()); stream = null; $('#scanner').hidden = true; };
$('#scanClose').onclick = stopScan;
$('#scanType').onclick = () => { stopScan(); show('add'); setTimeout(() => $('#nameQ').focus(), 50); };
const startScan = async () => {
  $('#scanner').hidden = false; $('#scanHint').textContent = 'Kamera startet …';
  try {
    const detector = await getDetector();
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
    const v = $('#video'); v.srcObject = stream; await v.play();
    $('#scanHint').textContent = 'Barcode in den Rahmen halten'; scanning = true;
    const tick = async () => {
      if (!scanning) return;
      try {
        const codes = await detector.detect(v);
        if (codes.length) { navigator.vibrate?.(60); const code = codes[0].rawValue; stopScan(); handleBarcode(code); return; }
      } catch { /* Frame noch nicht bereit */ }
      setTimeout(tick, 180);
    };
    tick();
  } catch (err) {
    stopScan(); show('add');
    toast(err.name === 'NotAllowedError' ? 'Kamera-Zugriff wurde verweigert' : 'Kamera nicht verfügbar');
  }
};

$('#btnScan').onclick = () => startScan();

// ---------- Einstellungen ----------
$('#btnSettings').onclick = () => {
  openSheet(`
    <h3>Einstellungen</h3>
    <label>Daten</label>
    <p class="note">${db.items.length} Artikel, ${db.shop.length} Listeneinträge. Alles liegt nur in diesem Browser – exportiere ab und zu eine Sicherung.</p>
    <div class="btns">
      <button class="pill ghost" id="s-exp">Sicherung kopieren</button>
      <button class="pill ghost" id="s-imp">Sicherung einfügen</button>
    </div>
    <textarea id="s-io" hidden style="width:100%;min-height:120px;margin-top:10px;border-radius:12px;padding:10px;font:13px monospace"></textarea>
    <div class="btns"><button class="pill ghost" id="s-close">Schließen</button></div>
    <p class="note">Version ${VERSION}</p>`);
  $('#s-close').onclick = closeSheet;
  $('#s-exp').onclick = async () => {
    const data = JSON.stringify({ items: db.items, shop: db.shop });
    try { await navigator.clipboard.writeText(data); toast('Sicherung in der Zwischenablage'); }
    catch { const t = $('#s-io'); t.hidden = false; t.value = data; t.select(); }
  };
  $('#s-imp').onclick = () => {
    const t = $('#s-io');
    if (t.hidden || !t.value.trim()) { t.hidden = false; t.value = ''; t.placeholder = 'Sicherung hier einfügen und nochmal tippen'; t.focus(); return; }
    try { const j = JSON.parse(t.value); if (!Array.isArray(j.items)) throw 0; db.items = j.items; db.shop = j.shop || []; save(); toast('Sicherung geladen'); closeSheet(); }
    catch { toast('Das ist keine gültige Sicherung'); }
  };
};

// ---------- Rezepte ----------
const BASICS = 'Salz, Pfeffer, Öl, Zucker und Wasser';
let base = 'all';
const foodInStock = () => db.items.filter((i) => i.qty > 0 && i.cat === 'food');
const haveMap = () => {
  const stock = foodInStock(); const m = {};
  for (const [k, ing] of Object.entries(ING)) {
    const hit = stock.find((i) => { const t = (i.name + ' ' + (i.brand || '')).toLowerCase(); return (ing.re.test(t) && !(ing.not && ing.not.test(t))) || matchesCategory(k, i.categories); });
    if (hit) m[k] = hit;
  }
  return m;
};
const evalRecipe = (r, have) => {
  const req = r.need.map((alt) => { const opts = [].concat(alt); const ok = opts.find((k) => have[k]); return { opts, key: ok || opts[0], item: ok ? have[ok] : null }; });
  const opt = r.opt.map((k) => ({ opts: [k], key: k, item: have[k] || null }));
  const missing = req.filter((x) => !x.item);
  return { r, req, opt, missing, hits: req.length - missing.length + opt.filter((x) => x.item).length };
};
const ingName = (x) => x.opts.map((k) => ING[k].label).join(' oder ');

const renderRecipes = () => { renderOwn(); renderWeb(); };
const renderOwn = () => {
  const have = haveMap();
  const used = Object.keys(have);
  if (base !== 'all' && !have[base]) base = 'all';
  $('#baseSel').innerHTML = `<option value="all">Alles, was da ist</option>` +
    used.sort((a, b) => ING[a].label.localeCompare(ING[b].label, 'de'))
      .map((k) => `<option value="${k}" ${k === base ? 'selected' : ''}>${esc(ING[k].label)} · ${esc(have[k].name)}</option>`).join('');
  let list = RECIPES.map((r) => evalRecipe(r, have));
  if (base !== 'all') list = list.filter((e) => e.r.need.flat().includes(base) || e.r.opt.includes(base));
  list = list.filter((e) => e.missing.length <= 3 && e.hits > 0).sort((a, b) => a.missing.length - b.missing.length || b.hits - a.hits);
  const ready = list.filter((e) => !e.missing.length).length;
  $('#recipeInfo').textContent = foodInStock().length
    ? `${ready} sofort kochbar, ${list.length - ready} mit wenigen fehlenden Zutaten. ${BASICS} setze ich als vorhanden voraus.`
    : '';
  if (!foodInStock().length) { $('#recipeList').innerHTML = `<div class="empty${rise(0)}"><b>Noch keine Lebensmittel.</b>Scanne erst ein paar Sachen, dann schlage ich Rezepte vor.</div>`; return; }
  if (!list.length) { $('#recipeList').innerHTML = `<div class="empty${rise(0)}"><b>Nichts Passendes.</b>Dafür fehlt zu viel. Probier eine andere Vorauswahl.</div>`; return; }
  $('#recipeList').innerHTML = list.map((e, i) => `
    <button class="recipe shell${rise(i + 2)}" data-n="${esc(e.r.n)}"><div class="core">
      <div class="rhead"><b>${esc(e.r.n)}</b><span class="time">${e.r.t} Min.</span></div>
      <div class="tags">${e.missing.length ? e.missing.map((x) => `<span class="tag exp">fehlt: ${esc(ingName(x))}</span>`).join('') : '<span class="tag ok">alles da</span>'}</div>
      <small>${esc(e.req.filter((x) => x.item).map((x) => ING[x.key].label).join(' · '))}</small>
    </div></button>`).join('');
};
$('#baseSel').addEventListener('change', (e) => { base = e.target.value; anim = true; renderRecipes(); anim = false; });

// ---------- Rezepte aus dem Netz (TheMealDB) ----------
const web = { cache: {}, loading: false, prog: '', err: '' };
const webKey = () => base;
const missLabel = (x) => (x.key ? ING[x.key].label : x.name);
const renderWeb = () => {
  const box = $('#webList');
  if (!foodInStock().length) { box.innerHTML = ''; return; }
  const meals = web.cache[webKey()];
  const head = `<h2>Mehr Ideen aus dem Netz <small>TheMealDB · englisch</small></h2>`;
  if (!meals) {
    box.innerHTML = head + (web.loading
      ? `<p class="status"><span class="spin"></span>Suche passende Gerichte … ${esc(web.prog)}</p>`
      : `${web.err ? `<p class="status err">${esc(web.err)}</p>` : ''}<div class="btns"><button class="pill" id="webLoad">Ideen aus dem Netz laden<span class="ico"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></button></div>`);
    return;
  }
  const have = haveMap(); const seen = {};
  const list = meals.map((m) => ({ m, c: classify(m, have) })).filter((e) => e.c.have.length)
    .sort((a, b) => a.c.missing.length - b.c.missing.length || b.c.have.length - a.c.have.length)
    .filter((e) => { const k = e.c.have[0].key; seen[k] = (seen[k] || 0) + 1; return seen[k] <= 5; }).slice(0, 20); // max. 5 je Hauptzutat
  if (!list.length) { box.innerHTML = head + '<p class="note">Keine passenden Gerichte gefunden.</p>'; return; }
  box.innerHTML = head + list.map((e, i) => `
    <button class="recipe web shell${rise(i + 2)}" data-id="${esc(e.m.id)}"><div class="core">
      <img src="${esc(e.m.img)}/small" alt="" loading="lazy" referrerpolicy="no-referrer">
      <div class="wmeta">
        <b>${esc(e.m.n)}</b>
        <small>${esc([e.m.area, e.m.cat].filter((x) => x && x !== 'Unknown').join(' · '))}</small>
        <div class="tags">${e.c.missing.length
          ? e.c.missing.slice(0, 3).map((x) => `<span class="tag exp">fehlt: ${esc(missLabel(x))}</span>`).join('') + (e.c.missing.length > 3 ? `<span class="tag exp">+${e.c.missing.length - 3}</span>` : '')
          : '<span class="tag ok">alles da</span>'}</div>
      </div>
    </div></button>`).join('');
};
const loadWeb = async () => {
  const key = webKey(); const have = haveMap();
  web.loading = true; web.err = ''; web.prog = ''; renderWeb();
  try {
    web.cache[key] = await fetchMeals(key === 'all' ? Object.keys(have) : [key], (d, t) => { web.prog = `${d}/${t}`; const st = $('#webList .status'); if (st) st.innerHTML = `<span class="spin"></span>Suche passende Gerichte … ${d}/${t}`; });
  } catch (err) { web.err = (err.message || 'Laden fehlgeschlagen') + ' – Internet da?'; }
  web.loading = false; anim = true; renderWeb(); anim = false;
};
$('#webList').addEventListener('click', (e) => {
  if (e.target.closest('#webLoad')) { loadWeb(); return; }
  const b = e.target.closest('.recipe'); if (!b) return;
  const m = (web.cache[webKey()] || []).find((x) => x.id === b.dataset.id); if (!m) return;
  const c = classify(m, haveMap());
  const li = (cls, title, sub) => `<li class="${cls}"><span class="dot"></span><div><b>${esc(title)}</b><small>${esc(sub)}</small></div></li>`;
  const steps = m.steps.split(/\r?\n+/).map((t) => t.replace(/^(step\s*)?\d+[.):]?\s*/i, '').trim()).filter((t) => t.length > 2);
  const tr = 'https://translate.google.com/?sl=en&tl=de&op=translate&text=' + encodeURIComponent((m.n + '\n\n' + m.ings.map((x) => `${x.measure} ${x.name}`).join('\n') + '\n\n' + m.steps).slice(0, 4500));
  openSheet(`
    <img class="hero" src="${esc(m.img)}" alt="" referrerpolicy="no-referrer">
    <h3>${esc(m.n)}</h3>
    <p class="note">${esc([m.area, m.cat].filter((x) => x && x !== 'Unknown').join(' · '))} · ${c.missing.length ? `${c.missing.length} Zutat${c.missing.length > 1 ? 'en fehlen' : ' fehlt'}` : 'alles da'}</p>
    <div class="btns links"><a class="pill ghost" href="${esc(tr)}" target="_blank" rel="noopener">Übersetzen</a>${m.yt ? `<a class="pill ghost" href="${esc(m.yt)}" target="_blank" rel="noopener">Video</a>` : ''}</div>
    <label>Zutaten</label>
    <ul class="ings">
      ${c.have.map((x) => li('have', ING[x.key].label, `${x.measure ? x.measure + ' ' + x.name + ' · ' : ''}du hast: ${x.item.name}`)).join('')}
      ${c.missing.map((x) => li('miss', missLabel(x), `${x.measure} ${x.name} · nicht im Vorrat`)).join('')}
    </ul>
    ${c.spice.length ? `<label>Gewürze &amp; Kleinkram (prüfen)</label><p class="note">${esc(c.spice.map((x) => `${x.name}${x.measure ? ' (' + x.measure + ')' : ''}`).join(', '))}</p>` : ''}
    <label>So geht's <small>(englisch)</small></label>
    <ol class="steps" lang="en">${steps.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
    <div class="btns">
      ${c.missing.length ? `<button class="pill" id="w-shop">Fehlendes auf die Einkaufsliste (${c.missing.length})<span class="ico"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></button>` : ''}
      <button class="pill ghost" id="w-close">Schließen</button>
    </div>`);
  $('#w-close').onclick = closeSheet;
  if (c.missing.length) $('#w-shop').onclick = () => { c.missing.forEach((x) => addToShop(missLabel(x), null, true)); save(); closeSheet(); toast(`${c.missing.length} Zutat${c.missing.length > 1 ? 'en' : ''} auf der Liste`); };
});

// Bestehende Artikel: Produktkategorie einmalig nachladen (für bessere Zuordnung)
const backfillCategories = async () => {
  const todo = db.items.filter((i) => i.barcode && i.cat === 'food' && !i.categories);
  let changed = false;
  for (const it of todo) {
    try {
      const r = await fetch(`https://${it.source || 'world.openfoodfacts.org'}/api/v2/product/${encodeURIComponent(it.barcode)}.json?fields=categories_tags`);
      const j = r.ok ? await r.json() : null;
      it.categories = cats(j && j.product && j.product.categories_tags); changed = true;
    } catch { break; } // offline – später nochmal
  }
  if (changed) save();
};
$('#recipeList').addEventListener('click', (e) => {
  const b = e.target.closest('.recipe'); if (!b) return;
  const ev = evalRecipe(RECIPES.find((r) => r.n === b.dataset.n), haveMap());
  const row = (x, opt) => `<li class="${x.item ? 'have' : 'miss'}"><span class="dot"></span><div><b>${esc(ingName(x))}${opt ? ' <em>optional</em>' : ''}</b>
    <small>${x.item ? esc(x.item.name) + ' · ' + esc(x.item.qty) + ' da' : 'nicht im Vorrat'}</small></div></li>`;
  openSheet(`
    <h3>${esc(ev.r.n)}</h3>
    <p class="note">${ev.r.t} Min. · ${ev.missing.length ? `${ev.missing.length} Zutat${ev.missing.length > 1 ? 'en fehlen' : ' fehlt'}` : 'alles da'}</p>
    <label>Zutaten</label>
    <ul class="ings">${ev.req.map((x) => row(x, false)).join('')}${ev.opt.map((x) => row(x, true)).join('')}</ul>
    <p class="note">Dazu: ${BASICS}.</p>
    <label>So geht's</label>
    <ol class="steps">${ev.r.s.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
    <div class="btns">
      ${ev.missing.length ? `<button class="pill" id="r-shop">Fehlendes auf die Einkaufsliste (${ev.missing.length})<span class="ico"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></button>` : ''}
      <button class="pill ghost" id="r-close">Schließen</button>
    </div>`);
  $('#r-close').onclick = closeSheet;
  if (ev.missing.length) $('#r-shop').onclick = () => { ev.missing.forEach((x) => addToShop(ingName(x), null, true)); save(); closeSheet(); toast(`${ev.missing.length} Zutat${ev.missing.length > 1 ? 'en' : ''} auf der Liste`); };
});

// ---------- Start ----------
setTimeout(backfillCategories, 1500);
$('#today').textContent = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
render();
const VERSION = '3.2';
if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  // Neue Version übernimmt → einmal neu laden, damit sie sofort sichtbar ist
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !sessionStorage.reloaded) { sessionStorage.reloaded = 1; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {});
}
