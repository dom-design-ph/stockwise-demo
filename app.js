'use strict';
/* StockWise inventory demo: plain JavaScript, no server. Data is kept in this browser (localStorage).
   Logins here only show how roles work in the full product. They are not real security. */

const KEY = 'stockwise-demo-v1';
const DAY = 86400000;

const TYPES = {
  cafe:        { label: 'Café',                    fnb: true,  locations: false, expiry: true },
  restaurant:  { label: 'Restaurant',              fnb: true,  locations: false, expiry: true },
  hotel:       { label: 'Hotel',                   fnb: false, locations: true,  expiry: false },
  supermarket: { label: 'Supermarket',             fnb: false, locations: false, expiry: true },
  warehouse:   { label: 'Warehouse / distributor', fnb: false, locations: true,  expiry: true }
};

const FALLBACK_CURRENCIES = ['USD', 'EUR', 'GBP', 'AUD', 'CAD', 'NZD', 'AED', 'SAR', 'QAR', 'PHP', 'INR', 'SGD', 'MYR', 'IDR', 'THB', 'JPY', 'NGN', 'KES', 'ZAR', 'BRL', 'MXN'];
const LOCALES = [
  ['en-US', 'English (United States)'], ['en-GB', 'English (United Kingdom)'], ['en-AU', 'English (Australia)'],
  ['en-PH', 'English (Philippines)'], ['en-IN', 'English (India)'], ['en-AE', 'English (UAE)'],
  ['en-NG', 'English (Nigeria)'], ['en-ZA', 'English (South Africa)'], ['en-SG', 'English (Singapore)'],
  ['de-DE', 'German number format'], ['fr-FR', 'French number format'], ['es-ES', 'Spanish number format'],
  ['pt-BR', 'Portuguese (Brazil) format'], ['ar-AE', 'Arabic (UAE) format'], ['ja-JP', 'Japanese format']
];
const REGION_CURRENCY = {
  US: 'USD', GB: 'GBP', IE: 'EUR', DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR', NL: 'EUR', BE: 'EUR', PT: 'EUR', AT: 'EUR', FI: 'EUR', GR: 'EUR',
  PH: 'PHP', IN: 'INR', AE: 'AED', SA: 'SAR', QA: 'QAR', KW: 'KWD', BH: 'BHD', OM: 'OMR', SG: 'SGD', MY: 'MYR', ID: 'IDR', TH: 'THB',
  VN: 'VND', JP: 'JPY', KR: 'KRW', CN: 'CNY', HK: 'HKD', TW: 'TWD', AU: 'AUD', NZ: 'NZD', CA: 'CAD', MX: 'MXN', BR: 'BRL', AR: 'ARS',
  CL: 'CLP', CO: 'COP', PE: 'PEN', ZA: 'ZAR', NG: 'NGN', KE: 'KES', GH: 'GHS', EG: 'EGP', MA: 'MAD', TR: 'TRY', PK: 'PKR', BD: 'BDT',
  LK: 'LKR', NP: 'NPR', CH: 'CHF', SE: 'SEK', NO: 'NOK', DK: 'DKK', PL: 'PLN', CZ: 'CZK', HU: 'HUF', RO: 'RON', IL: 'ILS', UA: 'UAH'
};
const TZ_REGION = {
  'Asia/Manila': 'PH', 'Asia/Dubai': 'AE', 'Asia/Riyadh': 'SA', 'Asia/Qatar': 'QA', 'Asia/Kuwait': 'KW', 'Asia/Bahrain': 'BH', 'Asia/Muscat': 'OM',
  'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Asia/Singapore': 'SG', 'Asia/Kuala_Lumpur': 'MY', 'Asia/Jakarta': 'ID', 'Asia/Bangkok': 'TH',
  'Asia/Ho_Chi_Minh': 'VN', 'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR', 'Asia/Shanghai': 'CN', 'Asia/Hong_Kong': 'HK', 'Asia/Taipei': 'TW',
  'Asia/Karachi': 'PK', 'Asia/Dhaka': 'BD', 'Asia/Colombo': 'LK', 'Asia/Kathmandu': 'NP', 'Asia/Jerusalem': 'IL',
  'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Europe/Berlin': 'DE', 'Europe/Paris': 'FR', 'Europe/Madrid': 'ES', 'Europe/Rome': 'IT',
  'Europe/Amsterdam': 'NL', 'Europe/Brussels': 'BE', 'Europe/Lisbon': 'PT', 'Europe/Vienna': 'AT', 'Europe/Zurich': 'CH', 'Europe/Stockholm': 'SE',
  'Europe/Oslo': 'NO', 'Europe/Copenhagen': 'DK', 'Europe/Warsaw': 'PL', 'Europe/Prague': 'CZ', 'Europe/Budapest': 'HU', 'Europe/Bucharest': 'RO',
  'Europe/Athens': 'GR', 'Europe/Helsinki': 'FI', 'Europe/Istanbul': 'TR', 'Europe/Kyiv': 'UA', 'Europe/Kiev': 'UA',
  'Africa/Lagos': 'NG', 'Africa/Nairobi': 'KE', 'Africa/Johannesburg': 'ZA', 'Africa/Accra': 'GH', 'Africa/Cairo': 'EG', 'Africa/Casablanca': 'MA',
  'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU', 'Australia/Brisbane': 'AU', 'Australia/Perth': 'AU', 'Australia/Adelaide': 'AU',
  'Pacific/Auckland': 'NZ', 'America/Toronto': 'CA', 'America/Vancouver': 'CA', 'America/Mexico_City': 'MX', 'America/Sao_Paulo': 'BR',
  'America/Argentina/Buenos_Aires': 'AR', 'America/Santiago': 'CL', 'America/Bogota': 'CO', 'America/Lima': 'PE',
  'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US', 'America/Phoenix': 'US'
};

const PERMS = {
  sell:     'Record sales',
  stock:    'Stock in / out and stock counts',
  products: 'Add and edit products',
  menu:     'Edit menu & recipes (incl. photos)',
  reorder:  'Reorder and receive deliveries',
  reports:  'View dashboard and export reports',
  costs:    'See cost prices and profit'
};

const MOVE_LABELS = { in: 'Stock in', out: 'Stock out', waste: 'Waste / damage', count: 'Stock count', sale: 'Sale', use: 'Used in recipe' };

const ROUTES = {
  dashboard: { title: 'Dashboard',      icon: '▦', render: viewDashboard, perm: 'reports' },
  sell:      { title: 'Sell',           icon: '＄', render: viewSell,      perm: 'sell' },
  products:  { title: 'Products',       icon: '▤', render: viewProducts,  perm: 'products' },
  stock:     { title: 'Stock in / out', icon: '⇅', render: viewStock,     perm: 'stock' },
  recipes:   { title: 'Menu & recipes', icon: '☕', render: viewRecipes,   perm: 'menu', fnb: true },
  reorder:   { title: 'Reorder',        icon: '⟳', render: viewReorder,   perm: 'reorder' },
  reports:   { title: 'Reports',        icon: '⬇', render: viewReports,   perm: 'reports' },
  staff:     { title: 'Staff & access', icon: '👥', render: viewStaff,     perm: 'admin' },
  settings:  { title: 'Settings',       icon: '⚙', render: viewSettings,  perm: 'admin' }
};

const PERIODS = [['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'This week'], ['last7', 'Last 7 days'], ['month', 'This month'], ['lastmonth', 'Last month'], ['custom', 'Custom']];

const ui = { search: '', cat: '', moveFilter: '', preselect: '', rep: { kind: 'week', from: '', to: '' } };

let type = 'cafe';
let state = null; // loaded at the bottom of this file, after all constants exist

/* ---------- storage, seed & migration ---------- */

function loadState(t) {
  try {
    const s = JSON.parse(localStorage.getItem(KEY + ':' + t));
    if (s && Array.isArray(s.products)) return migrate(s);
  } catch (e) { /* fall through to fresh sample data */ }
  return buildSeed(t);
}

function migrate(s) {
  if (!Array.isArray(s.users) || !s.users.length) s.users = seedUsers();
  s.settings = s.settings || {};
  if (typeof s.settings.logo !== 'string') s.settings.logo = '';
  (s.sales || []).forEach(x => { if (x.tax == null) x.tax = 0; if (!x.user) x.user = 'Staff'; });
  (s.recipes || []).forEach(r => { if (typeof r.image !== 'string') r.image = ''; });
  (s.products || []).forEach(p => { if (typeof p.image !== 'string') p.image = ''; });
  return s;
}

function save() {
  try {
    localStorage.setItem(KEY + ':' + type, JSON.stringify(state));
    localStorage.setItem(KEY + ':current', type);
    return true;
  } catch (e) {
    toast('Could not save. This browser\'s demo storage is full. Remove some photos or reset a demo business.', true);
    return false;
  }
}

function rng(seed) {
  return function () {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedUsers() {
  const mk = (name, username, pin, role, perms) => ({
    id: uid(), name, username, role, active: true, demoPin: pin, pinHash: hashPin(username, pin),
    perms: Object.fromEntries(Object.keys(PERMS).map(k => [k, perms.includes(k)]))
  });
  return [
    mk('Alex (Owner)', 'owner', '1234', 'admin', Object.keys(PERMS)),
    mk('Maria (Manager)', 'manager', '2222', 'staff', ['sell', 'stock', 'products', 'menu', 'reorder', 'reports']),
    mk('Sam (Staff)', 'staff', '0000', 'staff', ['sell', 'stock'])
  ];
}

function buildSeed(t) {
  const s = SAMPLE[t];
  const r = rng(t.length * 9973 + 17);
  const now = Date.now();
  const st = {
    version: 2,
    settings: { businessName: s.name, currency: 'USD', locale: 'en-US', taxName: 'Sales tax', taxRate: 0, pricesIncludeTax: false, logo: '' },
    users: seedUsers(), products: [], recipes: [], movements: [], sales: []
  };
  const byName = {};
  s.products.forEach((row, i) => {
    const [name, category, unit, cost, price, qty, reorder, supplier, location, expiryDays] = row;
    const p = {
      id: 'p' + (i + 1),
      sku: category.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() + '-' + (101 + i),
      barcode: Array.from({ length: 13 }, () => Math.floor(r() * 10)).join(''),
      name, category, unit, cost, price, qty, reorder, supplier,
      location: location || '', image: '',
      expiry: expiryDays != null ? isoDate(now + expiryDays * DAY) : ''
    };
    st.products.push(p);
    byName[name] = p;
  });
  (s.recipes || []).forEach((row, i) => {
    const [name, price, items] = row;
    st.recipes.push({ id: 'r' + (i + 1), name, price, image: '', items: items.map(([pn, q]) => ({ productId: byName[pn].id, qty: q })) });
  });

  // 45 days of sample sales and deliveries so dashboards and reports have data
  const staffNames = ['Sam (Staff)', 'Maria (Manager)', 'Sam (Staff)'];
  const sellables = [
    ...st.recipes.map(x => ({ kind: 'recipe', ref: x })),
    ...st.products.filter(p => p.price > 0).map(p => ({ kind: 'product', ref: p }))
  ];
  for (let d = 44; d >= 0; d--) {
    const day = new Date(now); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() - d);
    const dayStart = day.getTime();
    sellables.forEach(({ kind, ref }) => {
      const q = Math.floor(r() * s.demand) + 1;
      const ts = dayStart + (8 + Math.floor(r() * 11)) * 3600000 + Math.floor(r() * 3600000);
      if (ts > now) return;
      const cost = kind === 'recipe' ? recipeCost(ref, st.products) * q : ref.cost * q;
      const user = staffNames[Math.floor(r() * staffNames.length)];
      st.sales.push({ id: uid(), ts, name: ref.name, kind, refId: ref.id, qty: q, revenue: round2(ref.price * q), tax: 0, cost: round2(cost), user });
      st.movements.push({ id: uid(), ts, type: 'sale', productId: kind === 'product' ? ref.id : null, name: ref.name, qty: -q, unit: kind === 'recipe' ? 'sold' : ref.unit, note: 'Sale', user });
    });
    if (d % 4 === 1) {
      st.products.forEach((p, i) => {
        if (i % 3 !== d % 3) return;
        const q = Math.max(1, Math.round(p.reorder));
        st.movements.push({ id: uid(), ts: dayStart + 7.5 * 3600000, type: 'in', productId: p.id, name: p.name, qty: q, unit: p.unit, note: 'Delivery from ' + p.supplier, user: 'Maria (Manager)' });
      });
    }
    if (d % 6 === 2 && st.products.length) {
      const p = st.products[Math.floor(r() * st.products.length)];
      const q = Math.max(1, Math.round(p.reorder * 0.05 * 10) / 10);
      st.movements.push({ id: uid(), ts: dayStart + 21 * 3600000, type: 'waste', productId: p.id, name: p.name, qty: -q, unit: p.unit, note: 'Damaged / expired', user: 'Sam (Staff)' });
    }
  }
  st.movements.sort((a, b) => b.ts - a.ts);
  return st;
}

/* ---------- small SHA-256 (for demo PINs; never store PINs as plain text) ---------- */

const SHA_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];
function ror(x, n) { return (x >>> n) | (x << (32 - n)); }
function sha256hex(str) {
  const data = new TextEncoder().encode(str);
  const len = data.length;
  const total = ((len + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(total);
  buf.set(data);
  buf[len] = 0x80;
  const dv = new DataView(buf.buffer);
  const bits = len * 8;
  dv.setUint32(total - 4, bits >>> 0);
  dv.setUint32(total - 8, Math.floor(bits / 0x100000000));
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const W = new Array(64);
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) W[i] = dv.getUint32(off + i * 4) | 0;
    for (let i = 16; i < 64; i++) {
      const a = W[i - 15], b = W[i - 2];
      const s0 = ror(a, 7) ^ ror(a, 18) ^ (a >>> 3);
      const s1 = ror(b, 17) ^ ror(b, 19) ^ (b >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = ror(e, 6) ^ ror(e, 11) ^ ror(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA_K[i] + W[i]) | 0;
      const S0 = ror(a, 2) ^ ror(a, 13) ^ ror(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
function hashPin(username, pin) { return sha256hex('stockwise|' + username + '|' + pin); }

/* ---------- helpers ---------- */

function $(sel, el) { return (el || document).querySelector(sel); }
function uid() { return 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function round2(n) { return Math.round(n * 100) / 100; }
function round3(n) { return Math.round(n * 1000) / 1000; }
function sum(list, key) { return list.reduce((a, x) => a + (x[key] || 0), 0); }
function startOfDay(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
function addDays(ts, n) { const d = new Date(ts); d.setDate(d.getDate() + n); return d.getTime(); }
function isoDate(ts) { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function parseIso(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); }
function daysUntil(iso) { return iso ? Math.round((parseIso(iso).getTime() - startOfDay(Date.now())) / DAY) : null; }
function validImage(u) { return typeof u === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(u); }
function initials(name) {
  const words = String(name || '').replace(/\([^)]*\)/g, ' ').split(/\s+/).map(w => w.replace(/^[^\p{L}\p{N}]+/u, '')).filter(Boolean);
  return words.slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
}

function money(n) {
  try { return new Intl.NumberFormat(state.settings.locale, { style: 'currency', currency: state.settings.currency }).format(n || 0); }
  catch (e) { return (n || 0).toFixed(2) + ' ' + state.settings.currency; }
}
function num(n) { try { return new Intl.NumberFormat(state.settings.locale, { maximumFractionDigits: 3 }).format(n || 0); } catch (e) { return String(n); } }
function pct(n) { try { return new Intl.NumberFormat(state.settings.locale, { style: 'percent', maximumFractionDigits: 1 }).format(n || 0); } catch (e) { return Math.round((n || 0) * 100) + '%'; } }
function when(ts) { try { return new Intl.DateTimeFormat(state.settings.locale, { dateStyle: 'medium', timeStyle: 'short' }).format(ts); } catch (e) { return new Date(ts).toLocaleString(); } }
function dayText(ts) { try { return new Intl.DateTimeFormat(state.settings.locale, { dateStyle: 'medium' }).format(ts); } catch (e) { return isoDate(ts); } }
function dateOnly(iso) { return iso ? dayText(parseIso(iso).getTime()) : ''; }
function weekday(ts) { try { return new Intl.DateTimeFormat(state.settings.locale, { weekday: 'short' }).format(ts); } catch (e) { return ''; } }

function currencyList() {
  let list = [];
  try { if (Intl.supportedValuesOf) list = Intl.supportedValuesOf('currency'); } catch (e) { /* older browser */ }
  return list.length ? list : FALLBACK_CURRENCIES;
}
function currencyName(c) { try { return new Intl.DisplayNames(['en'], { type: 'currency' }).of(c); } catch (e) { return c; } }
function regionName(r) { try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(r); } catch (e) { return r; } }
function localeOptions() {
  const list = LOCALES.slice();
  const dev = navigator.language;
  if (dev && !list.some(([v]) => v.toLowerCase() === dev.toLowerCase())) list.unshift([dev, 'This device (' + dev + ')']);
  if (state.settings.locale && !list.some(([v]) => v === state.settings.locale)) list.unshift([state.settings.locale, state.settings.locale]);
  return list;
}

/* Guess the business's country from this device's time zone and language (no GPS or location permission needed) */
function detectLocation() {
  let region = '';
  try { region = TZ_REGION[Intl.DateTimeFormat().resolvedOptions().timeZone] || ''; } catch (e) { /* ignore */ }
  if (!region) {
    const langs = [...(navigator.languages || []), navigator.language].filter(Boolean);
    for (const l of langs) {
      try { const r = new Intl.Locale(l).maximize().region; if (r && REGION_CURRENCY[r]) { region = r; break; } } catch (e) { /* ignore */ }
    }
  }
  if (!region || !REGION_CURRENCY[region]) return null;
  const lang = (navigator.language || 'en').split('-')[0];
  let locale = lang + '-' + region;
  try { locale = Intl.getCanonicalLocales(locale)[0]; new Intl.NumberFormat(locale); } catch (e) { locale = 'en-US'; }
  return { region, currency: REGION_CURRENCY[region], locale };
}

function prod(id) { return state.products.find(p => p.id === id); }
function recipeCost(rec, products) {
  const list = products || state.products;
  return rec.items.reduce((s, it) => { const p = list.find(x => x.id === it.productId); return s + (p ? p.cost * it.qty : 0); }, 0);
}
function canMake(rec) {
  let n = Infinity;
  rec.items.forEach(it => { const p = prod(it.productId); n = Math.min(n, p && it.qty > 0 ? Math.floor((p.qty + 1e-9) / it.qty) : 0); });
  return n === Infinity ? 0 : Math.max(0, n);
}
function stockValue() { return state.products.reduce((s, p) => s + Math.max(p.qty, 0) * p.cost, 0); }
function stockStatus(p) {
  if (p.qty <= 0) return ['out', 'Out of stock'];
  if (p.qty <= p.reorder) return ['low', 'Low'];
  return ['ok', 'OK'];
}
function expiryTag(p) {
  const d = daysUntil(p.expiry);
  if (d == null) return '';
  if (d < 0) return '<span class="tag out">Expired</span>';
  if (d <= 7) return `<span class="tag low">${d === 0 ? 'Today' : 'In ' + d + ' d'}</span>`;
  return '';
}
function movedSet(days) {
  const since = Date.now() - days * DAY;
  const set = new Set();
  state.movements.forEach(m => { if (m.ts >= since && m.productId && m.qty < 0) set.add(m.productId); });
  state.sales.forEach(s => {
    if (s.ts < since) return;
    if (s.kind === 'product') set.add(s.refId);
    else { const r = state.recipes.find(x => x.id === s.refId); if (r) r.items.forEach(i => set.add(i.productId)); }
  });
  return set;
}
function taxSplit(gross) {
  const rate = state.settings.taxRate || 0;
  if (state.settings.pricesIncludeTax) { const net = gross / (1 + rate); return { net, tax: gross - net, total: gross }; }
  return { net: gross, tax: gross * rate, total: gross * (1 + rate) };
}
function thumb(name, image, cls) {
  return validImage(image)
    ? `<img class="thumb ${cls || ''}" src="${image}" alt="">`
    : `<span class="thumb ph ${cls || ''}" aria-hidden="true">${esc(initials(name))}</span>`;
}
function logoHtml(cls) {
  const s = state.settings;
  return validImage(s.logo)
    ? `<img class="logo-img ${cls || ''}" src="${s.logo}" alt="${esc(s.businessName)} logo">`
    : `<span class="logo ${cls || ''}" aria-hidden="true">${esc(initials(s.businessName) || 'SW')}</span>`;
}

let toastTimer;
function toast(msg, bad) {
  const el = $('#toast');
  el.textContent = msg;
  el.className = 'show' + (bad ? ' bad' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ''; }, 4200);
}

/* ---------- login & permissions ---------- */

function currentUser() {
  const u = sessionStorage.getItem(KEY + ':session');
  return u ? state.users.find(x => x.username === u && x.active) || null : null;
}
function isAdmin(u) { u = u || currentUser(); return !!u && u.role === 'admin'; }
function can(perm) {
  const u = currentUser();
  if (!u) return false;
  if (u.role === 'admin') return true;
  if (perm === 'admin') return false;
  return !!(u.perms && u.perms[perm]);
}
function userName() { const u = currentUser(); return u ? u.name : 'Staff'; }
function allowedRoutes() {
  return Object.entries(ROUTES).filter(([, v]) => (!v.fnb || TYPES[type].fnb) && can(v.perm)).map(([k]) => k);
}
function activeAdmins() { return state.users.filter(u => u.active && u.role === 'admin'); }

function viewLogin() {
  const s = state.settings;
  const demo = state.users.filter(u => u.active && u.demoPin);
  return `
    <div class="login-card">
      <div class="login-brand">${logoHtml('lg')}<div><strong>${esc(s.businessName)}</strong><small>StockWise inventory · ${esc(TYPES[type].label)}</small></div></div>
      <form id="login-form" autocomplete="off">
        <label class="field"><span>Username</span><input name="username" required autocapitalize="none" spellcheck="false"></label>
        <label class="field"><span>PIN</span><input name="pin" type="password" inputmode="numeric" required></label>
        <button class="btn primary wide" type="submit">Log in</button>
      </form>
      ${demo.length ? `<div class="demo-logins"><span>Demo logins, tap one to fill it in:</span>
        ${demo.map(u => `<button type="button" class="chip" data-action="fill-login" data-u="${esc(u.username)}" data-p="${esc(u.demoPin)}"><strong>${esc(u.name)}</strong><small>${esc(u.username)} · PIN ${esc(u.demoPin)}</small></button>`).join('')}
      </div>` : ''}
      <label class="field"><span>Demo business</span><select id="login-type">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}"${k === type ? ' selected' : ''}>${esc(v.label)}</option>`).join('')}</select></label>
      <p class="fine">This demo login only shows how owner and staff access works. The full version uses secure, server-side accounts.</p>
    </div>`;
}

function doLogin(username, pin) {
  const uname = String(username || '').trim().toLowerCase();
  const u = state.users.find(x => x.username === uname && x.active);
  if (!u || u.pinHash !== hashPin(uname, String(pin || '').trim())) return toast('Wrong username or PIN.', true);
  sessionStorage.setItem(KEY + ':session', u.username);
  const routes = allowedRoutes();
  location.hash = '#/' + (routes[0] || 'sell');
  render();
  toast('Welcome, ' + u.name + '.');
}

function logout() {
  sessionStorage.removeItem(KEY + ':session');
  render();
}

/* ---------- routing & shell ---------- */

function currentRoute() {
  const r = location.hash.replace(/^#\/?/, '') || 'dashboard';
  const routes = allowedRoutes();
  if (routes.includes(r)) return r;
  return routes[0] || null;
}

function render() {
  const user = currentUser();
  const loginEl = $('#login'), appEl = $('#app'), bottom = $('#bottom-nav');
  if (!user) {
    appEl.hidden = true; bottom.hidden = true; loginEl.hidden = false;
    loginEl.innerHTML = viewLogin();
    document.title = 'Log in · StockWise demo';
    return;
  }
  loginEl.hidden = true; loginEl.innerHTML = ''; appEl.hidden = false; bottom.hidden = false;
  const r = currentRoute();
  $('#brand-logo').innerHTML = logoHtml();
  $('#biz-name').textContent = state.settings.businessName;
  $('#type-pill').textContent = TYPES[type].label;
  $('#type-switch').innerHTML = Object.entries(TYPES).map(([k, v]) => `<option value="${k}"${k === type ? ' selected' : ''}>${esc(v.label)}</option>`).join('');
  $('#userchip').innerHTML = `${thumb(user.name, '', 'sm')}<div><strong>${esc(user.name)}</strong><small>${user.role === 'admin' ? 'Admin / owner' : 'Staff'}</small></div><button class="btn small" data-action="logout">Log out</button>`;
  const links = allowedRoutes()
    .map(k => { const v = ROUTES[k]; return `<a href="#/${k}"${k === r ? ' class="active" aria-current="page"' : ''}><span class="ic" aria-hidden="true">${v.icon}</span><span>${v.title}</span></a>`; })
    .join('');
  $('#nav').innerHTML = links;
  bottom.innerHTML = links;
  if (!r) {
    $('#page-title').textContent = 'No access';
    $('#view').innerHTML = '<div class="card"><p class="empty">Your account has no access yet. Ask the owner to give you access in Staff &amp; access.</p></div>';
    return;
  }
  $('#page-title').textContent = ROUTES[r].title;
  $('#view').innerHTML = ROUTES[r].render();
  document.title = ROUTES[r].title + ' · StockWise demo';
}

function switchType(t) {
  if (!TYPES[t] || t === type) return;
  save();
  type = t;
  state = loadState(type);
  ui.search = ''; ui.cat = ''; ui.moveFilter = ''; ui.preselect = '';
  save();
  render();
  toast('Switched to the ' + TYPES[t].label.toLowerCase() + ' demo' + (currentUser() ? '' : '. Please log in.'));
}

/* ---------- dashboard ---------- */

function viewDashboard() {
  const t = TYPES[type];
  const C = can('costs');
  const P = state.products;
  const now = Date.now();
  const retailVal = P.filter(p => p.price > 0).reduce((s, p) => s + Math.max(p.qty, 0) * p.price, 0);
  const low = P.filter(p => p.qty <= p.reorder).sort((a, b) => a.qty / (a.reorder || 1) - b.qty / (b.reorder || 1));
  const since7 = addDays(startOfDay(now), -6);
  const s7 = state.sales.filter(s => s.ts >= since7);
  const rev7 = sum(s7, 'revenue'), cost7 = sum(s7, 'cost');
  const s30 = state.sales.filter(s => s.ts >= now - 30 * DAY);

  const agg = {};
  s30.forEach(s => { const a = agg[s.name] || (agg[s.name] = { name: s.name, qty: 0, revenue: 0 }); a.qty += s.qty; a.revenue += s.revenue; });
  const top = Object.values(agg).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  const maxRev = top.length ? top[0].revenue : 1;

  const days = [];
  for (let i = 6; i >= 0; i--) {
    const st = addDays(startOfDay(now), -i), en = addDays(st, 1);
    days.push({ st, rev: state.sales.filter(s => s.ts >= st && s.ts < en).reduce((a, s) => a + s.revenue, 0) });
  }
  const maxDay = Math.max(1, ...days.map(d => d.rev));

  const moved = movedSet(14);
  const slow = P.filter(p => p.qty > 0 && !moved.has(p.id)).sort((a, b) => b.qty * b.cost - a.qty * a.cost).slice(0, 5);
  const expiring = t.expiry ? P.filter(p => p.expiry && p.qty > 0 && daysUntil(p.expiry) <= 7).sort((a, b) => a.expiry.localeCompare(b.expiry)) : [];

  const marginLabel = t.fnb ? 'Food & drink cost (7 days)' : 'Gross margin (7 days)';
  const marginValue = t.fnb ? (rev7 ? pct(cost7 / rev7) : '—') : (rev7 ? pct((rev7 - cost7) / rev7) : '—');

  return `
    <div class="kpis">
      ${C ? `<div class="kpi"><span>Stock value (at cost)</span><strong>${money(stockValue())}</strong><small>${P.length} products</small></div>` : ''}
      ${retailVal > 0 ? `<div class="kpi"><span>Stock value (selling price)</span><strong>${money(retailVal)}</strong><small>items sold as-is</small></div>` : ''}
      <div class="kpi"><span>Sales (last 7 days)</span><strong>${money(rev7)}</strong><small>${s7.reduce((a, s) => a + s.qty, 0)} items sold</small></div>
      ${C ? `<div class="kpi"><span>${marginLabel}</span><strong>${marginValue}</strong><small>${t.fnb ? 'lower is better' : 'after product cost'}</small></div>` : ''}
      <a class="kpi ${low.length ? 'warn' : ''}" href="#/reorder"><span>Low / out of stock</span><strong>${low.length}</strong><small>${low.length ? 'tap to reorder →' : 'all good'}</small></a>
    </div>

    <div class="grid">
      <div class="card">
        <div class="card-head"><h2>Sales, last 7 days</h2><a class="btn small" href="#/reports">Reports</a></div>
        <div class="bars">
          ${days.map(d => `<div class="bar" title="${esc(money(d.rev))}"><div class="fill" style="height:${Math.max(3, d.rev / maxDay * 100)}%"></div><span>${esc(weekday(d.st))}</span></div>`).join('')}
        </div>
      </div>

      <div class="card">
        <h2>Top sellers (30 days)</h2>
        ${top.length ? top.map(x => `
          <div class="hbar"><div class="hbar-label"><span>${esc(x.name)}</span><span>${money(x.revenue)}</span></div>
          <div class="hbar-track"><div class="hbar-fill" style="width:${x.revenue / maxRev * 100}%"></div></div></div>`).join('') : '<p class="empty">No sales yet.</p>'}
      </div>

      <div class="card">
        <h2>Needs reordering</h2>
        ${low.length ? `<ul class="list">${low.slice(0, 6).map(p => { const [cls, lbl] = stockStatus(p); return `<li><span>${esc(p.name)}</span><span>${num(p.qty)} ${esc(p.unit)} <span class="tag ${cls}">${lbl}</span></span></li>`; }).join('')}</ul>
        ${can('reorder') ? '<a class="btn small" href="#/reorder">Open reorder list</a>' : ''}` : '<p class="empty">Nothing below its reorder level.</p>'}
      </div>

      ${t.expiry ? `<div class="card">
        <h2>Expiring within 7 days</h2>
        ${expiring.length ? `<ul class="list">${expiring.slice(0, 6).map(p => `<li><span>${esc(p.name)}</span><span>${dateOnly(p.expiry)} ${expiryTag(p)}</span></li>`).join('')}</ul>` : '<p class="empty">Nothing expiring this week.</p>'}
      </div>` : ''}

      ${C ? `<div class="card">
        <h2>Slow movers (no use in 14 days)</h2>
        ${slow.length ? `<ul class="list">${slow.map(p => `<li><span>${esc(p.name)}</span><span>${money(p.qty * p.cost)} tied up</span></li>`).join('')}</ul>` : '<p class="empty">Everything is moving.</p>'}
      </div>` : ''}
    </div>`;
}

/* ---------- sell ---------- */

function viewSell() {
  const t = TYPES[type];
  const items = [
    ...(t.fnb ? state.recipes.map(r => ({ kind: 'recipe', id: r.id, name: r.name, price: r.price, image: r.image, avail: canMake(r), unit: 'can make' })) : []),
    ...state.products.filter(p => p.price > 0).map(p => ({ kind: 'product', id: p.id, name: p.name, price: p.price, image: p.image, avail: p.qty, unit: p.unit + ' in stock' }))
  ];
  const today = state.sales.filter(s => s.ts >= startOfDay(Date.now())).sort((a, b) => b.ts - a.ts);
  const taxNote = state.settings.taxRate ? `${esc(state.settings.taxName)} ${pct(state.settings.taxRate)} ${state.settings.pricesIncludeTax ? 'included in prices' : 'added at checkout'}` : 'No tax set' + (isAdmin() ? ' (see Settings)' : '');
  return `
    <p class="hint">Record a sale and stock comes off automatically${t.fnb ? ', including every ingredient in the recipe' : ''}. ${taxNote}.</p>
    <div class="sell-grid">
      ${items.map(i => `
        <div class="sell-card ${i.avail <= 0 ? 'disabled' : ''}">
          ${thumb(i.name, i.image, 'card-img')}
          <div class="sell-info"><strong>${esc(i.name)}</strong><span class="price">${money(i.price)}</span></div>
          <small>${num(i.avail)} ${esc(i.unit)}</small>
          <div class="sell-row">
            <input type="number" min="1" step="1" value="1" id="q-${i.kind}-${i.id}" aria-label="Quantity of ${esc(i.name)}">
            <button class="btn primary" data-action="sell" data-kind="${i.kind}" data-id="${i.id}" ${i.avail <= 0 ? 'disabled' : ''}>Sell</button>
          </div>
        </div>`).join('') || '<p class="empty">Nothing has a selling price yet.</p>'}
    </div>
    <div class="card">
      <h2>Today's sales · ${money(sum(today, 'revenue'))}</h2>
      ${today.length ? `<ul class="list">${today.slice(0, 12).map(s => `<li><span>${s.qty} × ${esc(s.name)}</span><span>${money(s.revenue)} · ${esc(s.user || '')} · ${esc(when(s.ts))}</span></li>`).join('')}</ul>` : '<p class="empty">No sales yet today.</p>'}
    </div>`;
}

function doSell(kind, id, qty) {
  if (!can('sell')) return toast('You don\'t have access to record sales.', true);
  if (!(qty > 0) || Math.floor(qty) !== qty) return toast('Enter a whole quantity above 0.', true);
  const now = Date.now();
  const by = userName();
  let name, gross;
  if (kind === 'recipe') {
    const r = state.recipes.find(x => x.id === id);
    if (!r) return;
    const short = r.items.filter(it => { const p = prod(it.productId); return !p || p.qty < it.qty * qty - 1e-9; });
    if (short.length) return toast('Not enough stock: ' + short.map(it => (prod(it.productId) || { name: 'missing item' }).name).join(', '), true);
    r.items.forEach(it => {
      const p = prod(it.productId);
      const used = round3(it.qty * qty);
      p.qty = round3(p.qty - used);
      state.movements.unshift({ id: uid(), ts: now, type: 'use', productId: p.id, name: p.name, qty: -used, unit: p.unit, note: `Used for ${qty} × ${r.name}`, user: by });
    });
    name = r.name; gross = r.price * qty;
    const split = taxSplit(gross);
    state.sales.push({ id: uid(), ts: now, name, kind, refId: r.id, qty, revenue: round2(split.net), tax: round2(split.tax), cost: round2(recipeCost(r) * qty), user: by });
  } else {
    const p = prod(id);
    if (!p) return;
    if (p.qty < qty - 1e-9) return toast(`Only ${num(p.qty)} ${p.unit} of ${p.name} in stock.`, true);
    p.qty = round3(p.qty - qty);
    state.movements.unshift({ id: uid(), ts: now, type: 'sale', productId: p.id, name: p.name, qty: -qty, unit: p.unit, note: 'Sale', user: by });
    name = p.name; gross = p.price * qty;
    const split = taxSplit(gross);
    state.sales.push({ id: uid(), ts: now, name, kind, refId: p.id, qty, revenue: round2(split.net), tax: round2(split.tax), cost: round2(p.cost * qty), user: by });
  }
  save();
  render();
  const split = taxSplit(gross);
  toast(`Sold ${qty} × ${name}: total ${money(split.total)}` + (split.tax ? ` (${state.settings.taxName} ${money(split.tax)})` : ''));
}

/* ---------- products ---------- */

function viewProducts() {
  const cats = [...new Set(state.products.map(p => p.category))].sort();
  return `
    <div class="toolbar">
      <input type="search" id="prod-search" placeholder="Search name, SKU, barcode, supplier…" value="${esc(ui.search)}" aria-label="Search products">
      <select id="prod-cat" aria-label="Filter by category"><option value="">All categories</option>${cats.map(c => `<option${c === ui.cat ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <span class="spacer"></span>
      <button class="btn primary" data-action="add-product">+ Add product</button>
    </div>
    <div id="prod-table">${productsTable()}</div>`;
}

function productsTable() {
  const t = TYPES[type];
  const C = can('costs');
  const q = ui.search.trim().toLowerCase();
  const list = state.products
    .filter(p => (!ui.cat || p.category === ui.cat) && (!q || [p.name, p.sku, p.barcode, p.supplier, p.location, p.category].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (!list.length) return '<p class="empty">No products match.</p>';
  return `<div class="table-wrap"><table>
    <thead><tr><th>Product</th><th>Category</th>${t.locations ? '<th>Location</th>' : ''}<th class="num">In stock</th><th class="num">Reorder at</th>${C ? '<th class="num">Cost</th>' : ''}<th class="num">Price</th>${C ? '<th class="num">Stock value</th>' : ''}${t.expiry ? '<th>Expiry</th>' : ''}<th></th></tr></thead>
    <tbody>${list.map(p => { const [cls, lbl] = stockStatus(p); return `<tr>
      <td><div class="prod-cell">${thumb(p.name, p.image, 'sm')}<div><strong>${esc(p.name)}</strong><small class="sub">${esc(p.sku)} · ${esc(p.barcode)}</small></div></div></td>
      <td>${esc(p.category)}</td>
      ${t.locations ? `<td>${esc(p.location)}</td>` : ''}
      <td class="num">${num(p.qty)} ${esc(p.unit)} <span class="tag ${cls}">${lbl}</span></td>
      <td class="num">${num(p.reorder)}</td>
      ${C ? `<td class="num">${money(p.cost)}</td>` : ''}
      <td class="num">${p.price > 0 ? money(p.price) : '<span class="muted">n/a</span>'}</td>
      ${C ? `<td class="num">${money(Math.max(p.qty, 0) * p.cost)}</td>` : ''}
      ${t.expiry ? `<td>${p.expiry ? dateOnly(p.expiry) + ' ' + expiryTag(p) : '<span class="muted">n/a</span>'}</td>` : ''}
      <td class="actions">${can('stock') ? `<button class="btn small" data-action="quick-stock" data-id="${p.id}">Stock</button>` : ''}<button class="btn small" data-action="edit-product" data-id="${p.id}">Edit</button></td>
    </tr>`; }).join('')}</tbody></table></div>`;
}

function field(label, name, value, inputType, extra) {
  return `<label class="field"><span>${label}</span><input name="${name}" type="${inputType || 'text'}" value="${esc(value)}" ${extra || ''}></label>`;
}

function imageField(current) {
  const ok = validImage(current);
  return `<div class="field img-field"><span>Photo</span>
    <div class="img-row">
      <div class="img-preview" id="img-preview">${ok ? `<img src="${current}" alt="">` : '<span>No photo</span>'}</div>
      <div class="img-btns">
        <label class="btn small">📷 Take or choose a photo<input type="file" id="img-file" accept="image/*" hidden></label>
        <button type="button" class="btn small" data-action="img-remove">Remove photo</button>
        <small>Works with a computer or a phone camera. Photos are resized automatically.</small>
      </div>
    </div>
    <input type="hidden" name="image" id="img-value" value="${ok ? current : ''}">
  </div>`;
}

/* Resize a photo in the browser so it fits in demo storage */
function readImage(file, maxSize, mime, cb) {
  if (!file || !/^image\//.test(file.type)) return toast('Please choose an image file.', true);
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * scale));
    c.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = c.getContext('2d');
    if (mime === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); }
    ctx.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    cb(c.toDataURL(mime, 0.8));
  };
  img.onerror = () => { URL.revokeObjectURL(url); toast('Could not read that image. Try a JPG or PNG.', true); };
  img.src = url;
}

function openModal(html, onSave) {
  const dlg = $('#modal');
  const form = $('#modal-form');
  form.innerHTML = html;
  form.onsubmit = e => {
    e.preventDefault();
    if (onSave(new FormData(form)) !== false) dlg.close();
  };
  dlg.showModal();
  const first = form.querySelector('input:not([disabled]):not([type=hidden]):not([type=file]), select');
  if (first) first.focus();
}

function openProductForm(id) {
  const t = TYPES[type];
  const editable = can('products');
  const C = can('costs');
  const p = id ? prod(id) : { name: '', sku: '', barcode: '', category: '', unit: 'pcs', cost: 0, price: 0, qty: 0, reorder: 0, supplier: '', location: '', expiry: '', image: '' };
  if (!p) return;
  const cats = [...new Set(state.products.map(x => x.category))];
  const sups = [...new Set(state.products.map(x => x.supplier).filter(Boolean))];
  openModal(`
    <h2>${id ? 'Edit product' : 'Add product'}</h2>
    ${imageField(p.image)}
    <div class="grid2">
      ${field('Name *', 'name', p.name, 'text', 'required maxlength="80"')}
      ${field('Category', 'category', p.category, 'text', 'list="cat-list" maxlength="40"')}
      ${field('SKU', 'sku', p.sku, 'text', 'maxlength="30"')}
      ${field('Barcode', 'barcode', p.barcode, 'text', 'inputmode="numeric" maxlength="30"')}
      ${field('Unit (pcs, kg, L, case…)', 'unit', p.unit, 'text', 'maxlength="15"')}
      ${field('Supplier', 'supplier', p.supplier, 'text', 'list="sup-list" maxlength="60"')}
      ${C ? field('Cost price', 'cost', p.cost, 'number', 'min="0" step="any"') : ''}
      ${field('Selling price (0 = not sold directly)', 'price', p.price, 'number', 'min="0" step="any"')}
      ${id ? `<label class="field"><span>In stock</span><input value="${esc(num(p.qty) + ' ' + p.unit)}" disabled><small>Change stock in “Stock in / out”.</small></label>`
           : field('Opening stock', 'qty', p.qty, 'number', 'min="0" step="any"')}
      ${field('Reorder when stock reaches', 'reorder', p.reorder, 'number', 'min="0" step="any"')}
      ${t.locations ? field('Location / bin', 'location', p.location, 'text', 'maxlength="40"') : ''}
      ${t.expiry ? field('Expiry date', 'expiry', p.expiry, 'date') : ''}
    </div>
    <datalist id="cat-list">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    <datalist id="sup-list">${sups.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    <div class="modal-actions">
      ${id && editable ? `<button type="button" class="btn danger" data-action="delete-product" data-id="${id}">Delete</button>` : ''}
      <span class="spacer"></span>
      <button type="button" class="btn" data-action="close-modal">Cancel</button>
      <button type="submit" class="btn primary">Save</button>
    </div>`, fd => {
    if (!can('products')) { toast('You don\'t have access to edit products.', true); return false; }
    const name = (fd.get('name') || '').trim();
    if (!name) { toast('Name is required.', true); return false; }
    const n = k => { const v = parseFloat(fd.get(k)); return isFinite(v) && v >= 0 ? v : 0; };
    const img = fd.get('image') || '';
    const data = {
      name,
      category: (fd.get('category') || '').trim() || 'General',
      sku: (fd.get('sku') || '').trim(),
      barcode: (fd.get('barcode') || '').trim(),
      unit: (fd.get('unit') || '').trim() || 'pcs',
      supplier: (fd.get('supplier') || '').trim(),
      cost: C ? n('cost') : p.cost, price: n('price'), reorder: n('reorder'),
      location: t.locations ? (fd.get('location') || '').trim() : (p.location || ''),
      expiry: t.expiry ? (fd.get('expiry') || '') : (p.expiry || ''),
      image: validImage(img) ? img : ''
    };
    if (id) {
      Object.assign(p, data);
      toast('Saved ' + name);
    } else {
      const np = Object.assign({ id: uid(), qty: round3(n('qty')) }, data);
      if (!np.sku) np.sku = np.category.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() + '-' + (100 + state.products.length + 1);
      state.products.push(np);
      if (np.qty > 0) state.movements.unshift({ id: uid(), ts: Date.now(), type: 'in', productId: np.id, name: np.name, qty: np.qty, unit: np.unit, note: 'Opening stock', user: userName() });
      toast('Added ' + name);
    }
    save(); render();
  });
}

function deleteProduct(id) {
  if (!can('products')) return;
  const p = prod(id);
  if (!p) return;
  const usedIn = state.recipes.filter(r => r.items.some(i => i.productId === id)).map(r => r.name);
  if (usedIn.length) return toast(`Can't delete: used in ${usedIn.join(', ')}. Remove it from those recipes first.`, true);
  if (!confirm(`Delete “${p.name}”? Its history stays in the movement log.`)) return;
  state.products = state.products.filter(x => x.id !== id);
  $('#modal').close();
  save(); render();
  toast('Deleted ' + p.name);
}

/* ---------- stock in / out ---------- */

function viewStock() {
  const opts = state.products.slice().sort((a, b) => a.name.localeCompare(b.name))
    .map(p => `<option value="${p.id}"${p.id === ui.preselect ? ' selected' : ''}>${esc(p.name)} (${num(p.qty)} ${esc(p.unit)})</option>`).join('');
  ui.preselect = '';
  return `
    <div class="card">
      <h2>Record a stock movement</h2>
      <form id="stock-form" class="grid4">
        <label class="field"><span>Product</span><select name="product" required>${opts}</select></label>
        <label class="field"><span>What happened</span><select name="kind">
          <option value="in">Stock in (delivery / received)</option>
          <option value="out">Stock out (used / issued${TYPES[type].locations ? ' to a department' : ''})</option>
          <option value="waste">Waste / damage / expired</option>
          <option value="count">Stock count (set the actual amount)</option>
        </select></label>
        <label class="field"><span>Quantity</span><input name="qty" type="number" min="0" step="any" required></label>
        <label class="field"><span>Note (optional)</span><input name="note" maxlength="80" placeholder="e.g. Invoice 1043, Housekeeping"></label>
        <div class="form-end"><button class="btn primary" type="submit">Save movement</button></div>
      </form>
    </div>
    <div class="card">
      <div class="card-head"><h2>Movement history</h2>
        <select id="move-filter" aria-label="Filter movements"><option value="">All movements</option>${Object.entries(MOVE_LABELS).map(([k, v]) => `<option value="${k}"${k === ui.moveFilter ? ' selected' : ''}>${v}</option>`).join('')}</select>
      </div>
      <div id="move-table">${movesTable()}</div>
    </div>`;
}

function movesTable() {
  const list = state.movements.filter(m => !ui.moveFilter || m.type === ui.moveFilter).slice(0, 150);
  if (!list.length) return '<p class="empty">No movements yet.</p>';
  return `<div class="table-wrap"><table>
    <thead><tr><th>When</th><th>Type</th><th>Item</th><th class="num">Qty</th><th>Note</th><th>By</th></tr></thead>
    <tbody>${list.map(m => `<tr>
      <td>${esc(when(m.ts))}</td>
      <td><span class="tag mv-${m.type}">${MOVE_LABELS[m.type] || m.type}</span></td>
      <td>${esc(m.name)}</td>
      <td class="num ${m.qty < 0 ? 'neg' : 'pos'}">${m.qty > 0 ? '+' : ''}${num(m.qty)} ${esc(m.unit)}</td>
      <td>${esc(m.note)}</td>
      <td>${esc(m.user)}</td>
    </tr>`).join('')}</tbody></table></div>`;
}

function applyMovement(pid, kind, qty, note) {
  if (!can('stock')) return toast('You don\'t have access to change stock.', true);
  const p = prod(pid);
  if (!p) return toast('Choose a product.', true);
  if (!MOVE_LABELS[kind] || kind === 'sale' || kind === 'use') return toast('Choose what happened.', true);
  if (!isFinite(qty) || qty < 0 || (kind !== 'count' && qty === 0)) return toast('Enter a valid quantity.', true);
  let delta;
  if (kind === 'in') delta = qty;
  else if (kind === 'out' || kind === 'waste') {
    if (qty > p.qty + 1e-9) return toast(`Only ${num(p.qty)} ${p.unit} in stock.`, true);
    delta = -qty;
  } else delta = qty - p.qty;
  delta = round3(delta);
  if (kind === 'count' && delta === 0) return toast('Count matches the system. Nothing to change.');
  p.qty = round3(p.qty + delta);
  const defaults = { in: 'Received', out: 'Issued', waste: 'Waste', count: `Counted ${num(qty)} ${p.unit}` };
  state.movements.unshift({ id: uid(), ts: Date.now(), type: kind, productId: p.id, name: p.name, qty: delta, unit: p.unit, note: note || defaults[kind], user: userName() });
  save(); render();
  toast(`${MOVE_LABELS[kind]}: ${p.name} ${delta > 0 ? '+' : ''}${num(delta)} ${p.unit}. Now ${num(p.qty)}.`);
}

/* ---------- menu & recipes ---------- */

function viewRecipes() {
  const C = can('costs');
  const recs = state.recipes;
  const avgFc = recs.length ? recs.reduce((a, r) => a + (r.price ? recipeCost(r) / r.price : 0), 0) / recs.length : 0;
  return `
    <div class="toolbar">
      <p class="hint">Each menu item lists its ingredients. Selling it deducts them from stock automatically.${C ? ` Average food cost: <strong>${pct(avgFc)}</strong> (most venues aim for 25–35%).` : ''}</p>
      <span class="spacer"></span>
      <button class="btn primary" data-action="add-recipe">+ Add menu item</button>
    </div>
    <div class="recipe-grid">
      ${recs.map(r => {
        const c = recipeCost(r), fc = r.price ? c / r.price : 0;
        return `<div class="card recipe">
          ${validImage(r.image) ? `<img class="recipe-img" src="${r.image}" alt="">` : `<div class="recipe-img ph"><span>${esc(initials(r.name))}</span><button class="btn small" data-action="edit-recipe" data-id="${r.id}">+ Add photo</button></div>`}
          <div class="card-head"><h2>${esc(r.name)}</h2><button class="btn small" data-action="edit-recipe" data-id="${r.id}">Edit</button></div>
          <div class="recipe-nums ${C ? '' : 'two'}">
            <div><small>Price</small><strong>${money(r.price)}</strong></div>
            ${C ? `<div><small>Cost</small><strong>${money(c)}</strong></div>
            <div><small>Food cost</small><strong class="${fc > 0.35 ? 'neg' : 'pos'}">${pct(fc)}</strong></div>` : ''}
            <div><small>Can make</small><strong>${num(canMake(r))}</strong></div>
          </div>
          <ul class="list small">${r.items.map(it => { const p = prod(it.productId); return `<li><span>${p ? esc(p.name) : '<em>missing</em>'}</span><span>${num(it.qty)} ${p ? esc(p.unit) : ''}${C ? ' · ' + money(p ? p.cost * it.qty : 0) : ''}</span></li>`; }).join('')}</ul>
        </div>`;
      }).join('') || '<p class="empty">No menu items yet.</p>'}
    </div>`;
}

function recipeRow(item) {
  const it = item || { productId: '', qty: '' };
  const opts = state.products.slice().sort((a, b) => a.name.localeCompare(b.name))
    .map(p => `<option value="${p.id}"${p.id === it.productId ? ' selected' : ''}>${esc(p.name)} (${esc(p.unit)})</option>`).join('');
  return `<div class="rec-row">
    <select name="ing" aria-label="Ingredient"><option value="">Choose ingredient…</option>${opts}</select>
    <input name="ingqty" type="number" min="0" step="any" value="${esc(it.qty)}" placeholder="Qty per item" aria-label="Quantity per item">
    <button type="button" class="btn small" data-action="remove-row" aria-label="Remove ingredient">✕</button>
  </div>`;
}

function openRecipeForm(id) {
  const r = id ? state.recipes.find(x => x.id === id) : { name: '', price: 0, items: [], image: '' };
  if (!r) return;
  openModal(`
    <h2>${id ? 'Edit menu item' : 'Add menu item'}</h2>
    ${imageField(r.image)}
    <div class="grid2">
      ${field('Name *', 'name', r.name, 'text', 'required maxlength="60"')}
      ${field('Selling price', 'price', r.price, 'number', 'min="0" step="any"')}
    </div>
    <h3>Ingredients used per item</h3>
    <div id="rec-rows">${(r.items.length ? r.items : [null]).map(recipeRow).join('')}</div>
    <button type="button" class="btn small" data-action="add-row">+ Add ingredient</button>
    <div class="modal-actions">
      ${id ? `<button type="button" class="btn danger" data-action="delete-recipe" data-id="${id}">Delete</button>` : ''}
      <span class="spacer"></span>
      <button type="button" class="btn" data-action="close-modal">Cancel</button>
      <button type="submit" class="btn primary">Save</button>
    </div>`, fd => {
    if (!can('menu')) { toast('You don\'t have access to edit the menu.', true); return false; }
    const name = (fd.get('name') || '').trim();
    if (!name) { toast('Name is required.', true); return false; }
    const ids = fd.getAll('ing'), qtys = fd.getAll('ingqty');
    const items = [];
    ids.forEach((pid, i) => { const q = parseFloat(qtys[i]); if (pid && prod(pid) && isFinite(q) && q > 0) items.push({ productId: pid, qty: q }); });
    if (!items.length) { toast('Add at least one ingredient with a quantity.', true); return false; }
    const price = Math.max(0, parseFloat(fd.get('price')) || 0);
    const img = fd.get('image') || '';
    const image = validImage(img) ? img : '';
    if (id) Object.assign(r, { name, price, items, image });
    else state.recipes.push({ id: uid(), name, price, items, image });
    save(); render();
    toast('Saved ' + name);
  });
}

function deleteRecipe(id) {
  if (!can('menu')) return;
  const r = state.recipes.find(x => x.id === id);
  if (!r || !confirm(`Delete menu item “${r.name}”?`)) return;
  state.recipes = state.recipes.filter(x => x.id !== id);
  $('#modal').close();
  save(); render();
  toast('Deleted ' + r.name);
}

/* ---------- reorder ---------- */

function suggestedQty(p) { return Math.ceil(Math.max(p.reorder * 2 - p.qty, p.reorder, 1)); }

function lowBySupplier() {
  const groups = {};
  state.products.filter(p => p.qty <= p.reorder).forEach(p => { const k = p.supplier || 'No supplier'; (groups[k] = groups[k] || []).push(p); });
  return groups;
}

function viewReorder() {
  const C = can('costs');
  const groups = lowBySupplier();
  const keys = Object.keys(groups).sort();
  if (!keys.length) return '<div class="card"><p class="empty">Nothing is at or below its reorder level. 🎉</p></div>';
  return `<p class="hint">Items at or below their reorder level, grouped by supplier. Suggested quantity brings stock back to twice the reorder level.</p>` +
    keys.map(k => {
      const list = groups[k];
      const total = list.reduce((a, p) => a + suggestedQty(p) * p.cost, 0);
      return `<div class="card">
        <div class="card-head"><h2>${esc(k)}</h2>${C ? `<span class="muted">Estimated ${money(total)}</span>` : ''}</div>
        <div class="table-wrap"><table>
          <thead><tr><th>Product</th><th class="num">In stock</th><th class="num">Reorder at</th><th class="num">Suggested order</th>${C ? '<th class="num">Est. cost</th>' : ''}</tr></thead>
          <tbody>${list.map(p => { const [cls, lbl] = stockStatus(p); return `<tr><td>${esc(p.name)}</td><td class="num">${num(p.qty)} ${esc(p.unit)} <span class="tag ${cls}">${lbl}</span></td><td class="num">${num(p.reorder)}</td><td class="num"><strong>${num(suggestedQty(p))} ${esc(p.unit)}</strong></td>${C ? `<td class="num">${money(suggestedQty(p) * p.cost)}</td>` : ''}</tr>`; }).join('')}</tbody>
        </table></div>
        <div class="modal-actions">
          <button class="btn" data-action="copy-order" data-supplier="${esc(k)}">Copy order text</button>
          <button class="btn primary" data-action="receive" data-supplier="${esc(k)}">Mark as received</button>
        </div>
      </div>`;
    }).join('');
}

function receiveSupplier(sup) {
  if (!can('reorder')) return;
  const list = lowBySupplier()[sup] || [];
  if (!list.length) return;
  const now = Date.now();
  list.forEach(p => {
    const q = suggestedQty(p);
    p.qty = round3(p.qty + q);
    state.movements.unshift({ id: uid(), ts: now, type: 'in', productId: p.id, name: p.name, qty: q, unit: p.unit, note: 'Order received from ' + sup, user: userName() });
  });
  save(); render();
  toast(`Received ${list.length} item${list.length > 1 ? 's' : ''} from ${sup}.`);
}

function copyOrder(sup) {
  const list = lowBySupplier()[sup] || [];
  const text = `Order from ${state.settings.businessName} to ${sup}:\n` + list.map(p => `- ${p.name}: ${num(suggestedQty(p))} ${p.unit}`).join('\n') + '\nThank you!';
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => toast('Order copied. Paste it into WhatsApp, SMS or email.'), () => window.prompt('Copy this order:', text));
  } else window.prompt('Copy this order:', text);
}

/* ---------- reports & Excel export ---------- */

function periodRange(kind, from, to) {
  const today = startOfDay(Date.now());
  const tomorrow = addDays(today, 1);
  const now = new Date();
  switch (kind) {
    case 'today': return [today, tomorrow, 'Today'];
    case 'yesterday': return [addDays(today, -1), today, 'Yesterday'];
    case 'week': { const dow = (new Date(today).getDay() + 6) % 7; return [addDays(today, -dow), tomorrow, 'This week']; }
    case 'last7': return [addDays(today, -6), tomorrow, 'Last 7 days'];
    case 'month': return [new Date(now.getFullYear(), now.getMonth(), 1).getTime(), tomorrow, 'This month'];
    case 'lastmonth': return [new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime(), new Date(now.getFullYear(), now.getMonth(), 1).getTime(), 'Last month'];
    default: {
      let a = from ? parseIso(from).getTime() : addDays(today, -6);
      let b = to ? addDays(parseIso(to).getTime(), 1) : tomorrow;
      if (b <= a) { const tmp = a; a = addDays(b, -1); b = addDays(tmp, 1); }
      return [a, b, 'Custom'];
    }
  }
}
function rangeText(st, en) {
  const last = addDays(en, -1);
  return isoDate(st) === isoDate(last) ? dayText(st) : dayText(st) + ' – ' + dayText(last);
}

function reportData(st, en) {
  const sales = state.sales.filter(s => s.ts >= st && s.ts < en).sort((a, b) => a.ts - b.ts);
  const moves = state.movements.filter(m => m.ts >= st && m.ts < en).sort((a, b) => a.ts - b.ts);
  const byItem = {};
  sales.forEach(s => {
    const a = byItem[s.name] || (byItem[s.name] = { name: s.name, qty: 0, revenue: 0, cost: 0, tax: 0 });
    a.qty += s.qty; a.revenue += s.revenue; a.cost += s.cost; a.tax += s.tax || 0;
  });
  const items = Object.values(byItem).sort((a, b) => b.revenue - a.revenue);
  const days = [];
  for (let d = st; d < en && days.length < 1100; d = addDays(d, 1)) {
    const de = addDays(d, 1);
    const ss = sales.filter(s => s.ts >= d && s.ts < de);
    days.push({ ds: d, count: ss.length, qty: sum(ss, 'qty'), revenue: sum(ss, 'revenue'), cost: sum(ss, 'cost'), tax: sum(ss, 'tax') });
  }
  const waste = moves.filter(m => m.type === 'waste');
  const wasteCost = waste.reduce((a, m) => { const p = prod(m.productId); return a + (p ? -m.qty * p.cost : 0); }, 0);
  return { sales, moves, items, days, revenue: sum(sales, 'revenue'), cost: sum(sales, 'cost'), tax: sum(sales, 'tax'), qty: sum(sales, 'qty'), wasteCost, wasteCount: waste.length };
}

function viewReports() {
  const C = can('costs');
  const [st, en, label] = periodRange(ui.rep.kind, ui.rep.from, ui.rep.to);
  const R = reportData(st, en);
  const gp = R.revenue - R.cost;
  return `
    <div class="card">
      <div class="seg" role="group" aria-label="Report period">${PERIODS.map(([k, l]) => `<button type="button" class="seg-btn${k === ui.rep.kind ? ' on' : ''}" data-action="rep-period" data-k="${k}">${l}</button>`).join('')}</div>
      ${ui.rep.kind === 'custom' ? `<div class="custom-range">
        <label class="field"><span>From</span><input type="date" id="rep-from" value="${esc(ui.rep.from || isoDate(st))}"></label>
        <label class="field"><span>To</span><input type="date" id="rep-to" value="${esc(ui.rep.to || isoDate(addDays(en, -1)))}"></label>
      </div>` : ''}
      <div class="report-head">
        <div><strong>${esc(label)}</strong><span class="muted"> · ${esc(rangeText(st, en))}</span></div>
        <button class="btn primary" data-action="export-xlsx">⬇ Export to Excel (.xlsx)</button>
      </div>
      <p class="fine">The Excel file has sheets for Summary, Sales by item, Daily sales, Sales log, Stock movements and Stock on hand${C ? '' : ' (cost and profit columns are hidden for your account)'}.</p>
    </div>

    <div class="kpis">
      <div class="kpi"><span>Net sales</span><strong>${money(R.revenue)}</strong><small>${R.sales.length} transactions</small></div>
      <div class="kpi"><span>Items sold</span><strong>${num(R.qty)}</strong><small>${R.items.length} different items</small></div>
      <div class="kpi"><span>${esc(state.settings.taxName || 'Tax')} collected</span><strong>${money(R.tax)}</strong><small>${state.settings.taxRate ? pct(state.settings.taxRate) : 'no tax set'}</small></div>
      ${C ? `<div class="kpi"><span>Gross profit</span><strong>${money(gp)}</strong><small>${R.revenue ? pct(gp / R.revenue) + ' margin' : '—'}</small></div>
      <div class="kpi"><span>Waste / damage</span><strong>${money(R.wasteCost)}</strong><small>${R.wasteCount} entries</small></div>` : ''}
    </div>

    <div class="grid">
      <div class="card">
        <h2>Sales by item</h2>
        ${R.items.length ? `<div class="table-wrap"><table><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Net sales</th>${C ? '<th class="num">Profit</th>' : ''}</tr></thead>
        <tbody>${R.items.slice(0, 15).map(i => `<tr><td>${esc(i.name)}</td><td class="num">${num(i.qty)}</td><td class="num">${money(i.revenue)}</td>${C ? `<td class="num">${money(i.revenue - i.cost)}</td>` : ''}</tr>`).join('')}</tbody></table></div>` : '<p class="empty">No sales in this period.</p>'}
      </div>
      <div class="card">
        <h2>Daily totals</h2>
        ${R.days.length ? `<div class="table-wrap"><table><thead><tr><th>Date</th><th class="num">Transactions</th><th class="num">Net sales</th></tr></thead>
        <tbody>${R.days.slice(-31).reverse().map(d => `<tr><td>${esc(dayText(d.ds))}</td><td class="num">${d.count}</td><td class="num">${money(d.revenue)}</td></tr>`).join('')}</tbody></table></div>
        ${R.days.length > 31 ? '<p class="fine">Showing the last 31 days. The Excel file has every day.</p>' : ''}` : '<p class="empty">No days in this period.</p>'}
      </div>
    </div>`;
}

function exportXlsx() {
  if (!can('reports')) return toast('You don\'t have access to reports.', true);
  const C = can('costs');
  const S = XLSX_STYLE;
  const [st, en, label] = periodRange(ui.rep.kind, ui.rep.from, ui.rep.to);
  const R = reportData(st, en);
  const cur = state.settings.currency;
  const taxName = state.settings.taxName || 'Tax';
  const H = v => ({ v, s: S.header });
  const M = v => ({ v: round2(v), s: S.money });
  const MB = v => ({ v: round2(v), s: S.moneyBold });
  const Q = v => ({ v, s: Number.isInteger(v) ? S.int : S.qty });
  const QB = v => ({ v, s: Number.isInteger(v) ? S.intBold : S.qtyBold });
  const I = v => ({ v, s: S.int });
  const DT = ts => ({ v: xlDate(ts), s: S.datetime });
  const D = ts => ({ v: xlDate(ts), s: S.date });
  const P = v => ({ v, s: S.pct });
  const B = v => ({ v, s: S.bold });
  const sheets = [];

  // Summary
  const summary = [
    [{ v: state.settings.businessName, s: S.title }],
    [{ v: 'Sales & stock report', s: S.bold }],
    ['Period', `${label}: ${rangeText(st, en)}`],
    ['From', D(st)],
    ['To', D(addDays(en, -1))],
    ['Generated', DT(Date.now())],
    ['Generated by', userName()],
    ['Currency', `${cur} (${currencyName(cur)})`],
    [],
    [H('Metric'), H('Value')],
    ['Transactions', I(R.sales.length)],
    ['Items sold', Q(R.qty)],
    [`Net sales (${cur})`, M(R.revenue)],
    [`${taxName} collected (${cur})`, M(R.tax)],
    [`Gross sales incl. ${taxName} (${cur})`, M(R.revenue + R.tax)]
  ];
  if (C) {
    summary.push(
      [`Cost of goods sold (${cur})`, M(R.cost)],
      [`Gross profit (${cur})`, M(R.revenue - R.cost)],
      ['Gross margin', P(R.revenue ? (R.revenue - R.cost) / R.revenue : 0)],
      [`Waste / damage at cost (${cur})`, M(R.wasteCost)],
      [`Stock value now, at cost (${cur})`, M(stockValue())]
    );
  }
  summary.push(['Products low or out of stock now', I(state.products.filter(p => p.qty <= p.reorder).length)]);
  sheets.push({ name: 'Summary', cols: [38, 42], rows: summary });

  // Sales by item
  {
    const head = ['Item', 'Qty sold', `Net sales (${cur})`, `${taxName} (${cur})`].concat(C ? [`Cost (${cur})`, `Gross profit (${cur})`, 'Margin'] : []);
    const rows = [head.map(H)];
    R.items.forEach(i => rows.push([i.name, Q(i.qty), M(i.revenue), M(i.tax)].concat(C ? [M(i.cost), M(i.revenue - i.cost), P(i.revenue ? (i.revenue - i.cost) / i.revenue : 0)] : [])));
    const end = rows.length;
    rows.push([B('Total'), QB(R.qty), MB(R.revenue), MB(R.tax)].concat(C ? [MB(R.cost), MB(R.revenue - R.cost), { v: R.revenue ? (R.revenue - R.cost) / R.revenue : 0, s: S.pct }] : []));
    sheets.push({ name: 'Sales by item', cols: [34, 12, 18, 16].concat(C ? [16, 18, 10] : []), rows, header: 1, filterCols: head.length, filterEnd: end });
  }

  // Daily sales
  {
    const head = ['Date', 'Transactions', 'Items sold', `Net sales (${cur})`, `${taxName} (${cur})`].concat(C ? [`Cost (${cur})`, `Gross profit (${cur})`] : []);
    const rows = [head.map(H)];
    R.days.forEach(d => rows.push([D(d.ds), I(d.count), Q(d.qty), M(d.revenue), M(d.tax)].concat(C ? [M(d.cost), M(d.revenue - d.cost)] : [])));
    const end = rows.length;
    rows.push([B('Total'), { v: R.sales.length, s: S.intBold }, QB(R.qty), MB(R.revenue), MB(R.tax)].concat(C ? [MB(R.cost), MB(R.revenue - R.cost)] : []));
    sheets.push({ name: 'Daily sales', cols: [14, 14, 12, 18, 16].concat(C ? [16, 18] : []), rows, header: 1, filterCols: head.length, filterEnd: end });
  }

  // Sales log
  {
    const head = ['Date & time', 'Item', 'Qty', `Net sales (${cur})`, `${taxName} (${cur})`].concat(C ? [`Cost (${cur})`] : []).concat(['Staff']);
    const rows = [head.map(H)];
    R.sales.forEach(s => rows.push([DT(s.ts), s.name, Q(s.qty), M(s.revenue), M(s.tax || 0)].concat(C ? [M(s.cost)] : []).concat([s.user || ''])));
    sheets.push({ name: 'Sales log', cols: [18, 32, 8, 16, 14].concat(C ? [14] : []).concat([20]), rows, header: 1, filterCols: head.length, filterEnd: rows.length });
  }

  // Stock movements
  {
    const head = ['Date & time', 'Type', 'Item', 'Qty', 'Unit', 'Note', 'Staff'];
    const rows = [head.map(H)];
    R.moves.forEach(m => rows.push([DT(m.ts), MOVE_LABELS[m.type] || m.type, m.name, Q(m.qty), m.unit, m.note || '', m.user || '']));
    sheets.push({ name: 'Stock movements', cols: [18, 16, 32, 10, 8, 34, 20], rows, header: 1, filterCols: head.length, filterEnd: rows.length });
  }

  // Stock on hand (current)
  {
    const t = TYPES[type];
    const head = ['SKU', 'Barcode', 'Product', 'Category'].concat(t.locations ? ['Location'] : []).concat(['In stock', 'Unit', 'Reorder at', 'Status'])
      .concat(C ? [`Cost (${cur})`, `Stock value (${cur})`] : []).concat([`Selling price (${cur})`, 'Supplier']).concat(t.expiry ? ['Expiry'] : []);
    const rows = [head.map(H)];
    state.products.slice().sort((a, b) => a.name.localeCompare(b.name)).forEach(p => {
      rows.push([p.sku, p.barcode, p.name, p.category].concat(t.locations ? [p.location] : []).concat([Q(p.qty), p.unit, Q(p.reorder), stockStatus(p)[1]])
        .concat(C ? [M(p.cost), M(Math.max(p.qty, 0) * p.cost)] : []).concat([p.price > 0 ? M(p.price) : '', p.supplier]).concat(t.expiry ? [p.expiry ? D(parseIso(p.expiry).getTime()) : ''] : []));
    });
    const end = rows.length;
    if (C) {
      const total = [B('Total')].concat(new Array(head.length - 1).fill(''));
      total[head.indexOf(`Stock value (${cur})`)] = MB(stockValue());
      rows.push(total);
    }
    const widths = { SKU: 10, Barcode: 16, Product: 32, Category: 16, Location: 14, 'In stock': 10, Unit: 8, 'Reorder at': 11, Status: 13, Supplier: 24, Expiry: 12 };
    sheets.push({ name: 'Stock on hand', cols: head.map(h => widths[h] || 16), rows, header: 1, filterCols: head.length, filterEnd: end });
  }

  const blob = buildXlsx(sheets);
  const slug = state.settings.businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'stockwise';
  const fname = `${slug}-report-${isoDate(st)}_to_${isoDate(addDays(en, -1))}.xlsx`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fname;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Excel report downloaded: ' + fname);
}

/* ---------- staff & access (admin only) ---------- */

function viewStaff() {
  const me = currentUser();
  return `
    <div class="toolbar">
      <p class="hint">Add staff, set their PIN and choose exactly what each person can do. Admins / owners can do everything, including this page and Settings.</p>
      <span class="spacer"></span>
      <button class="btn primary" data-action="add-user">+ Add staff</button>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Access</th><th>Status</th><th></th></tr></thead>
      <tbody>${state.users.map(u => `<tr>
        <td><div class="prod-cell">${thumb(u.name, '', 'sm')}<strong>${esc(u.name)}</strong>${u.id === me.id ? ' <span class="tag">You</span>' : ''}</div></td>
        <td>${esc(u.username)}</td>
        <td>${u.role === 'admin' ? '<span class="tag ok">Admin / owner</span>' : '<span class="tag">Staff</span>'}</td>
        <td class="wrap">${u.role === 'admin' ? 'Everything' : (Object.keys(PERMS).filter(k => u.perms && u.perms[k]).map(k => esc(PERMS[k])).join(', ') || '<span class="muted">No access</span>')}</td>
        <td>${u.active ? '<span class="tag ok">Active</span>' : '<span class="tag out">Disabled</span>'}</td>
        <td class="actions"><button class="btn small" data-action="edit-user" data-id="${u.id}">Edit</button></td>
      </tr>`).join('')}</tbody>
    </table></div>`;
}

function openUserForm(id) {
  if (!isAdmin()) return;
  const me = currentUser();
  const u = id ? state.users.find(x => x.id === id) : { name: '', username: '', role: 'staff', active: true, perms: { sell: true } };
  if (!u) return;
  openModal(`
    <h2>${id ? 'Edit staff member' : 'Add staff member'}</h2>
    <div class="grid2">
      ${field('Full name *', 'name', u.name, 'text', 'required maxlength="50"')}
      ${field('Username * (for logging in)', 'username', u.username, 'text', 'required maxlength="20" autocapitalize="none" spellcheck="false"')}
      <label class="field"><span>${id ? 'New PIN (leave blank to keep)' : 'PIN * (4–8 digits)'}</span><input name="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password"></label>
      <label class="field"><span>Role</span><select name="role" id="user-role">
        <option value="staff"${u.role === 'staff' ? ' selected' : ''}>Staff: only the access ticked below</option>
        <option value="admin"${u.role === 'admin' ? ' selected' : ''}>Admin / owner: full access</option>
      </select></label>
    </div>
    <fieldset class="perms" id="perm-box" ${u.role === 'admin' ? 'disabled' : ''}>
      <legend>What can this person do?</legend>
      ${Object.entries(PERMS).map(([k, l]) => `<label class="check"><input type="checkbox" name="perm_${k}" ${u.role === 'admin' || (u.perms && u.perms[k]) ? 'checked' : ''}> ${esc(l)}</label>`).join('')}
      <p class="fine">Admins always have full access, including Staff &amp; access and Settings.</p>
    </fieldset>
    <label class="check"><input type="checkbox" name="active" ${u.active ? 'checked' : ''}> Account active (untick to block login without deleting)</label>
    <div class="modal-actions">
      ${id && id !== me.id ? `<button type="button" class="btn danger" data-action="delete-user" data-id="${id}">Delete</button>` : ''}
      <span class="spacer"></span>
      <button type="button" class="btn" data-action="close-modal">Cancel</button>
      <button type="submit" class="btn primary">Save</button>
    </div>`, fd => {
    const name = (fd.get('name') || '').trim();
    const username = (fd.get('username') || '').trim().toLowerCase();
    const pin = (fd.get('pin') || '').trim();
    const role = fd.get('role') === 'admin' ? 'admin' : 'staff';
    const active = fd.get('active') === 'on';
    if (!name) { toast('Name is required.', true); return false; }
    if (!/^[a-z0-9._-]{2,20}$/.test(username)) { toast('Username: 2–20 characters, letters, numbers, dot, dash or underscore.', true); return false; }
    if (state.users.some(x => x.username === username && x.id !== id)) { toast('That username is already taken.', true); return false; }
    if ((!id || pin) && !/^\d{4,8}$/.test(pin)) { toast('PIN must be 4–8 digits.', true); return false; }
    if (id && username !== u.username && !pin) { toast('Changing the username needs a new PIN too.', true); return false; }
    const perms = Object.fromEntries(Object.keys(PERMS).map(k => [k, role === 'admin' || fd.get('perm_' + k) === 'on']));
    // Keep at least one active admin
    const adminsAfter = state.users.filter(x => (x.id === id ? (role === 'admin' && active) : (x.role === 'admin' && x.active))).length + (!id && role === 'admin' && active ? 1 : 0);
    if (adminsAfter < 1) { toast('There must always be at least one active admin / owner.', true); return false; }
    if (id) {
      const wasMe = u.id === me.id;
      Object.assign(u, { name, username, role, active, perms });
      if (pin) { u.pinHash = hashPin(username, pin); delete u.demoPin; }
      if (wasMe) sessionStorage.setItem(KEY + ':session', username);
    } else {
      state.users.push({ id: uid(), name, username, role, active, perms, pinHash: hashPin(username, pin) });
    }
    save(); render();
    toast('Saved ' + name + '.');
  });
}

function deleteUser(id) {
  if (!isAdmin()) return;
  const me = currentUser();
  const u = state.users.find(x => x.id === id);
  if (!u || u.id === me.id) return;
  if (u.role === 'admin' && u.active && activeAdmins().length <= 1) return toast('You can\'t delete the last admin / owner.', true);
  if (!confirm(`Delete ${u.name}? They won't be able to log in. Their past sales and stock history stay.`)) return;
  state.users = state.users.filter(x => x.id !== id);
  $('#modal').close();
  save(); render();
  toast('Deleted ' + u.name + '.');
}

/* ---------- settings (admin only) ---------- */

function viewSettings() {
  const s = state.settings;
  const curs = currencyList();
  return `
    <div class="card">
      <h2>Business</h2>
      <div class="logo-row">
        <div class="logo-preview">${logoHtml('xl')}</div>
        <div class="img-btns">
          <label class="btn">⬆ Upload logo<input type="file" id="logo-file" accept="image/*" hidden></label>
          ${validImage(s.logo) ? '<button class="btn" data-action="logo-remove">Remove logo</button>' : ''}
          <small>Shown on the login screen and the menu. PNG with a transparent background looks best.</small>
        </div>
      </div>
      <form id="settings-form" class="grid2">
        ${field('Business name', 'businessName', s.businessName, 'text', 'maxlength="60" required')}
        <div class="field"><span>Location settings</span>
          <button type="button" class="btn" data-action="detect-location">📍 Use this device's country</button>
          <small>Picks currency and number format from this device's time zone and language. No GPS needed.</small>
        </div>
        <label class="field"><span>Currency</span><select name="currency" id="set-currency">${curs.map(c => `<option value="${c}"${c === s.currency ? ' selected' : ''}>${c} · ${esc(currencyName(c))}</option>`).join('')}</select>
          <small>Changes the label only. Amounts are not converted.</small></label>
        <label class="field"><span>Number &amp; date format</span><select name="locale" id="set-locale">${localeOptions().map(([v, l]) => `<option value="${esc(v)}"${v === s.locale ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
        ${field('Tax name (VAT, GST, Sales tax…)', 'taxName', s.taxName, 'text', 'maxlength="20"')}
        ${field('Tax rate %', 'taxRate', round2((s.taxRate || 0) * 100), 'number', 'min="0" max="100" step="any"')}
        <label class="check"><input type="checkbox" name="pricesIncludeTax" ${s.pricesIncludeTax ? 'checked' : ''}> Selling prices already include tax</label>
        <div class="form-end"><button class="btn primary" type="submit">Save settings</button></div>
      </form>
    </div>
    <div class="card">
      <h2>Demo data</h2>
      <p>This is a demo. Everything is saved only in this browser on this device. Switch business type with “Demo business” at the top.</p>
      <button class="btn danger" data-action="reset-demo">Reset ${esc(TYPES[type].label)} demo to sample data</button>
    </div>
    <div class="card">
      <h2>About StockWise</h2>
      <p>Inventory for cafés, restaurants, hotels, supermarkets and warehouses: staff logins with access control, stock in and out, recipes that deduct ingredients, menu photos, low-stock alerts, expiry tracking, supplier reorders and Excel reports. Works worldwide with any currency and tax.</p>
      <p class="muted">The full version adds secure cloud accounts, multiple branches, automatic backup and support.</p>
    </div>`;
}

function saveSettings(fd) {
  if (!isAdmin()) return;
  const s = state.settings;
  const name = (fd.get('businessName') || '').trim();
  if (!name) return toast('Business name is required.', true);
  const cur = fd.get('currency');
  const loc = fd.get('locale');
  const rate = parseFloat(fd.get('taxRate'));
  s.businessName = name;
  if (currencyList().includes(cur)) s.currency = cur;
  try { if (loc) { const canon = Intl.getCanonicalLocales(loc)[0]; new Intl.NumberFormat(canon); s.locale = canon; } } catch (e) { /* keep previous */ }
  s.taxName = (fd.get('taxName') || '').trim() || 'Tax';
  s.taxRate = isFinite(rate) && rate >= 0 && rate <= 100 ? rate / 100 : 0;
  s.pricesIncludeTax = fd.get('pricesIncludeTax') === 'on';
  save(); render();
  toast('Settings saved.');
}

function detectLocationIntoForm() {
  const g = detectLocation();
  if (!g) return toast('Could not tell the country from this device. Please choose the currency yourself.', true);
  const curSel = $('#set-currency'), locSel = $('#set-locale');
  if (curSel && [...curSel.options].some(o => o.value === g.currency)) curSel.value = g.currency;
  if (locSel) {
    if (![...locSel.options].some(o => o.value === g.locale)) locSel.insertAdjacentHTML('afterbegin', `<option value="${esc(g.locale)}">${esc(regionName(g.region))} format (${esc(g.locale)})</option>`);
    locSel.value = g.locale;
  }
  toast(`Detected ${regionName(g.region)}: ${g.currency}. Press “Save settings” to keep it.`);
}

/* ---------- events ---------- */

document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const a = el.dataset.action, id = el.dataset.id;
  switch (a) {
    case 'fill-login': {
      const f = $('#login-form');
      if (f) { f.username.value = el.dataset.u; f.pin.value = el.dataset.p; }
      break;
    }
    case 'logout': logout(); break;
    case 'add-product': if (can('products')) openProductForm(); break;
    case 'edit-product': openProductForm(id); break;
    case 'delete-product': deleteProduct(id); break;
    case 'quick-stock': ui.preselect = id; if (location.hash === '#/stock') render(); else location.hash = '#/stock'; break;
    case 'close-modal': $('#modal').close(); break;
    case 'sell': { const input = document.getElementById(`q-${el.dataset.kind}-${id}`); doSell(el.dataset.kind, id, parseFloat(input ? input.value : '1')); break; }
    case 'add-recipe': if (can('menu')) openRecipeForm(); break;
    case 'edit-recipe': if (can('menu')) openRecipeForm(id); break;
    case 'delete-recipe': deleteRecipe(id); break;
    case 'add-row': $('#rec-rows').insertAdjacentHTML('beforeend', recipeRow()); break;
    case 'remove-row': { if (document.querySelectorAll('.rec-row').length > 1) el.closest('.rec-row').remove(); break; }
    case 'img-remove': { const v = $('#img-value'), p = $('#img-preview'); if (v) v.value = ''; if (p) p.innerHTML = '<span>No photo</span>'; break; }
    case 'receive': receiveSupplier(el.dataset.supplier); break;
    case 'copy-order': copyOrder(el.dataset.supplier); break;
    case 'rep-period': ui.rep.kind = el.dataset.k; render(); break;
    case 'export-xlsx': exportXlsx(); break;
    case 'add-user': openUserForm(); break;
    case 'edit-user': openUserForm(id); break;
    case 'delete-user': deleteUser(id); break;
    case 'detect-location': detectLocationIntoForm(); break;
    case 'logo-remove': if (isAdmin()) { state.settings.logo = ''; save(); render(); toast('Logo removed.'); } break;
    case 'reset-demo':
      if (isAdmin() && confirm('Reset this demo business to the original sample data? Your changes to it, including staff and photos, will be lost.')) {
        const me = currentUser();
        state = buildSeed(type); save();
        if (me && !state.users.some(u => u.username === me.username)) sessionStorage.removeItem(KEY + ':session');
        render(); toast('Demo data reset.');
      }
      break;
  }
});

document.addEventListener('input', e => {
  if (e.target.id === 'prod-search') { ui.search = e.target.value; $('#prod-table').innerHTML = productsTable(); }
});

document.addEventListener('change', e => {
  const id = e.target.id;
  if (id === 'prod-cat') { ui.cat = e.target.value; $('#prod-table').innerHTML = productsTable(); }
  else if (id === 'move-filter') { ui.moveFilter = e.target.value; $('#move-table').innerHTML = movesTable(); }
  else if (id === 'type-switch' || id === 'login-type') switchType(e.target.value);
  else if (id === 'rep-from' || id === 'rep-to') { ui.rep[id === 'rep-from' ? 'from' : 'to'] = e.target.value; render(); }
  else if (id === 'user-role') {
    const box = $('#perm-box');
    if (box) { box.disabled = e.target.value === 'admin'; if (box.disabled) box.querySelectorAll('input').forEach(i => { i.checked = true; }); }
  }
  else if (id === 'img-file') {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    readImage(file, 480, 'image/jpeg', url => {
      $('#img-value').value = url;
      $('#img-preview').innerHTML = `<img src="${url}" alt="">`;
    });
  }
  else if (id === 'logo-file') {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!isAdmin()) return;
    readImage(file, 256, 'image/png', url => {
      const old = state.settings.logo;
      state.settings.logo = url;
      if (!save()) { state.settings.logo = old; return; }
      render(); toast('Logo updated.');
    });
  }
});

document.addEventListener('submit', e => {
  const id = e.target.id;
  if (id === 'login-form') {
    e.preventDefault();
    doLogin(e.target.username.value, e.target.pin.value);
  } else if (id === 'stock-form') {
    e.preventDefault();
    const fd = new FormData(e.target);
    applyMovement(fd.get('product'), fd.get('kind'), parseFloat(fd.get('qty')), (fd.get('note') || '').trim());
  } else if (id === 'settings-form') {
    e.preventDefault();
    saveSettings(new FormData(e.target));
  }
});

window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

/* ---------- start ---------- */
{
  const saved = localStorage.getItem(KEY + ':current');
  if (TYPES[saved]) type = saved;
  state = loadState(type);
  save();
  render();
}
