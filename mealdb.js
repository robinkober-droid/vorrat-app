// TheMealDB (kostenloser Test-Key "1", private Nutzung): englische Rezepte aus dem Netz.
// Jede Produktart aus recipes.js bekommt ein englisches Muster (passt auf MealDB-Zutaten
// UND auf Open-Food-Facts-Kategorien wie "en:grated-cheeses") und Suchbegriffe für die API.
const API = 'https://www.themealdb.com/api/json/v1/1/';

export const EN = {
  nudeln: [/^(en:)?(.*[ -])?(pastas?|spaghetti|penne( rigate)?|fusilli|farfalle|macaroni|rigatoni|tagliatelle|linguine( pasta)?|fettuccine|pappardelle( pasta)?|paccheri( pasta)?|lasagne sheets|egg-noodles|vermicelli pasta)$/, ['Spaghetti', 'Penne Rigate', 'Macaroni', 'Farfalle', 'Tagliatelle', 'Rigatoni']],
  reis: [/^(en:)?((basmati|jasmine|brown|white|long-grain|risotto|arborio)[ -])?rices?$/, ['Rice', 'Basmati Rice', 'Jasmine Rice']],
  kartoffeln: [/^(en:)?((charlotte|floury|small|new|baby)[ -])?potato(es)?$/, ['Potatoes']],
  hack: [/minced[ -](beef|meats?|pork)|^(en:)?(lean minced beef|beef mince|ground beef|minced-meats?)$/, ['Minced Beef', 'Lean Minced Beef']],
  haehnchen: [/^(en:)?(chickens?|poultr(y|ies)|chicken[ -](breasts?|thighs|legs|fillets?|breast-fillets|meat))$/, ['Chicken', 'Chicken Breast', 'Chicken Breasts', 'Chicken Thighs']],
  schnitzel: [/^(en:)?(pork|veal|pork[ -](loin|chops?|escalopes?)|schnitzels?)$/, ['Pork', 'Veal']],
  wurst: [/^(en:)?(.*[ -])?(sausages?|frankfurters?|hot-dogs?)$/, ['Sausages']],
  speck: [/^(en:)?(bacons?|pancetta|lardons?)$/, ['Bacon']],
  schinken: [/^(en:)?(hams?|cooked-hams?|parma ham|prosciutto)$/, ['Ham']],
  lachs: [/salmon/, ['Salmon']],
  thunfisch: [/tuna/, ['Tuna']],
  eier: [/^(en:)?(eggs?|egg yolks|egg white|free-range eggs?.*|free-range egg.*|chicken-eggs|free-range-chicken-eggs)$/, ['Eggs', 'Egg']],
  milch: [/^(en:)?((whole|semi-skimmed|skimmed|uht|fresh|pasteuri[sz]ed)[ -])*milks?$/, ['Milk']],
  sahne: [/^(en:)?((double|single|heavy|whipping|cooking|sour|fresh)[ -])?creams?$|^(en:)?(creme[ -]fraiche|cooking-creams)$/, ['Double Cream', 'Heavy Cream', 'Creme Fraiche']],
  butter: [/^(en:)?((salted|unsalted|chilled)[ -])?butters?$/, ['Butter']],
  kaese: [/^(en:)?((cheddar|gouda|grated|shredded|hard|semi-hard|monterey jack|colby jack|shredded mexican|shredded monterey jack|gruyère|emmental|sliced)[ -])*cheeses?$|^(en:)?(gouda|cheddar|gruyère|emmental)$/, ['Cheddar Cheese', 'Cheese']],
  parmesan: [/parmesan|parmigiano|pecorino|grana/, ['Parmesan', 'Parmesan Cheese']],
  mozzarella: [/mozzarella/, ['Mozzarella', 'Mozzarella Balls']],
  feta: [/feta/, ['Feta']],
  quark: [/quark|fromage frais|skyr/, []],
  joghurt: [/yog(h)?urts?$/, ['Greek Yogurt', 'Yogurt']],
  frischkaese: [/cream[ -]cheeses?$/, ['Cream Cheese']],
  tomaten: [/^(en:)?((baby plum|cherry|grape|plum|vine|fresh)[ -])?tomato(es)?$/, ['Tomatoes', 'Cherry Tomatoes']],
  tomatendose: [/canned[ -]tomatoes|chopped[ -]tomatoes|diced tomatoes|tinned tomatos|passata|tomato[ -]sauces?|strained-tomatoes|crushed tomatoes/, ['Chopped Tomatoes', 'Canned Tomatoes', 'Passata']],
  tomatenmark: [/tomato[ -]pur[eé]e|tomato[ -]pastes?|tomato-concentrates?/, ['Tomato Puree']],
  zwiebel: [/^(en:)?((red|chopped|spring|white|yellow)[ -])?onions?$|shallots?|challots/, ['Onion', 'Onions']],
  knoblauch: [/^(en:)?(garlic|garlic cloves?|minced garlic)$/, ['Garlic']],
  paprika: [/^(en:)?((red|yellow|green)[ -])(peppers?|bell[ -]peppers?)$|^(en:)?(bell-peppers|sweet-peppers)$/, ['Red Pepper']],
  zucchini: [/zucchini|courgettes?/, ['Zucchini', 'Courgettes']],
  karotten: [/carrots?/, ['Carrots']],
  brokkoli: [/^(en:)?broccolis?$/, ['Broccoli']],
  spinat: [/spinach/, ['Spinach']],
  erbsen: [/^(en:)?((frozen|garden)[ -])?peas$/, ['Peas', 'Frozen Peas']],
  mais: [/sweetcorn|^(en:)?(sweet-)?corns?$|creamed corn/, ['Sweetcorn']],
  kidney: [/kidney[ -]beans|pinto beans|black beans/, ['Kidney Beans']],
  linsen: [/lentils|toor dal/, ['Lentils', 'Brown Lentils']],
  champignons: [/mushrooms?$/, ['Mushrooms', 'Chestnut Mushroom']],
  gurke: [/cucumbers?/, ['Cucumber']],
  salat: [/lettuces?|little gem|^rocket$|^(en:)?salads$/, ['Lettuce']],
  ananas: [/pineapple/, []],
  brot: [/^(en:)?(breads?|baguettes?|crusty bread|wholegrain bread|naan bread)$/, ['Bread']],
  toast: [/sandwich-breads|sliced-breads|toast/, []],
  tortilla: [/tortillas?|^(en:)?wraps?$/, ['Flour Tortilla', 'Tortillas']],
  mehl: [/^(en:)?((plain|self-raising|white|wheat|all-purpose)[ -])?flours?$/, ['Plain Flour', 'Flour']],
  semmelbroesel: [/breadcrumbs/, ['Breadcrumbs']],
  haferflocken: [/oats|oatmeal|oat-flakes/, ['Oats', 'Rolled Oats']],
  banane: [/bananas?/, ['Banana']],
  apfel: [/^(en:)?((bramley|braeburn)[ -])?apples?$/, ['Apples']],
  bruehe: [/stock|broths?|bouillon/, ['Chicken Stock', 'Vegetable Stock']],
  kokosmilch: [/coconut[ -](milk|cream)/, ['Coconut Milk']],
  curry: [/curry[ -](powder|paste)|madras paste|massaman|thai (red|green) curry paste/, ['Curry Powder']],
  sojasauce: [/soy[ -]sauces?/, ['Soy Sauce']],
  pesto: [/pesto/, []],
};

// Wird nicht als „fehlt“ gezählt, sondern als „Gewürze & Kleinkram“ angezeigt.
const BASIC = /^(salt|sea salt|kosher salt|pepper|black pepper|water|cold water|(extra virgin )?olive oil|oil|vegetable oil|sunflower oil|rapeseed oil|canola oil|peanut oil|(caster |granulated |brown )?sugar)$/;
const SPICE = /cumin|coriander|turmeric|cinnamon|nutmeg|oregano|thyme|basil|parsley|rosemary|bay lea|chil+i|cayenne|garam|masala|^paprika$|smoked paprika|smoky paprika|ginger|cloves$|cardamom|mint|dill|sage|tarragon|chives|vanilla|seasoning|cajun|saffron|fenugreek|star anise|marjoram|mustard|bicarbonate|baking|yeast|vinegar|honey|worcestershire|tabasco|hot ?sauce|lemon|lime|cilantro|stock cube|salt|pepper flakes|allspice|sesame seed/;

// Priorität, wenn „Alles, was da ist“ gewählt ist: zuerst Hauptzutaten suchen.
const MAIN = ['haehnchen', 'hack', 'lachs', 'thunfisch', 'schnitzel', 'wurst', 'speck', 'schinken', 'nudeln', 'reis', 'kartoffeln', 'linsen', 'kidney', 'eier', 'tomatendose', 'feta', 'mozzarella', 'kaese', 'brokkoli', 'spinat'];

const cacheGet = (id) => { try { return JSON.parse(localStorage.getItem('mdb.' + id)); } catch { return null; } };
const cachePut = (id, m) => { try { localStorage.setItem('mdb.' + id, JSON.stringify(m)); } catch { /* Speicher voll – egal */ } };

const getJSON = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error('TheMealDB antwortet nicht (' + r.status + ')'); return r.json(); };

const slim = (m) => {
  const ings = [];
  for (let i = 1; i <= 20; i++) {
    const name = (m['strIngredient' + i] || '').trim();
    if (name) ings.push({ name, measure: (m['strMeasure' + i] || '').trim() });
  }
  return { id: m.idMeal, n: m.strMeal, cat: m.strCategory, area: m.strArea, img: m.strMealThumb, steps: m.strInstructions || '', yt: m.strYoutube || '', src: m.strSource || '', ings };
};

const lookup = async (id) => {
  const c = cacheGet(id); if (c) return c;
  const j = await getJSON(`${API}lookup.php?i=${encodeURIComponent(id)}`);
  const m = j.meals && j.meals[0]; if (!m) return null;
  const s = slim(m); cachePut(id, s); return s;
};

// Lädt passende Gerichte für die Produktarten. Gibt eine Liste schlanker Rezepte zurück.
export const fetchMeals = async (keys, onProgress = () => {}) => {
  const use = keys.length === 1 ? keys : MAIN.filter((k) => keys.includes(k)).slice(0, 6);
  // Treffer je Produktart sammeln, damit nicht eine Zutat (z. B. Hähnchen) alles verdrängt
  const perKey = [];
  const hits = new Map(); // id -> wie viele deiner Produktarten darin vorkommen
  for (const k of use) {
    const ids = new Set();
    for (const term of (EN[k] ? EN[k][1].slice(0, 2) : [])) {
      const j = await getJSON(`${API}filter.php?i=${encodeURIComponent(term.replace(/ /g, '_'))}`);
      (j.meals || []).forEach((m) => ids.add(m.idMeal));
    }
    ids.forEach((id) => hits.set(id, (hits.get(id) || 0) + 1));
    perKey.push([...ids]);
  }
  // Gerichte mit mehreren deiner Zutaten zuerst, danach reihum je Produktart
  const multi = [...hits].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const pick = new Set(multi.slice(0, 12));
  const cap = keys.length === 1 ? 36 : 40;
  for (let i = 0; pick.size < cap && perKey.some((l) => i < l.length); i++) {
    for (const l of perKey) if (l[i] && pick.size < cap) pick.add(l[i]);
  }
  const list = [...pick];
  const out = []; let done = 0;
  const worker = async () => {
    while (list.length) {
      const id = list.shift();
      try { const m = await lookup(id); if (m) out.push(m); } catch { /* einzelnes Rezept überspringen */ }
      onProgress(++done, done + list.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return out;
};

// Ordnet jede Zutat eines MealDB-Rezepts ein: vorhanden, fehlt oder Gewürz/Basis.
export const classify = (meal, have) => {
  const res = { have: [], missing: [], spice: [] };
  for (const ing of meal.ings) {
    const t = ing.name.toLowerCase();
    const key = Object.keys(EN).find((k) => EN[k][0].test(t));
    if (key && have[key]) res.have.push({ ...ing, key, item: have[key] });
    else if (BASIC.test(t) || (!key && SPICE.test(t))) res.spice.push(ing);
    else res.missing.push({ ...ing, key });
  }
  return res;
};

// Prüft OFF-Kategorien eines Artikels gegen die englischen Muster.
export const matchesCategory = (key, cats) => !!(EN[key] && cats && cats.some((c) => EN[key][0].test(c)));
