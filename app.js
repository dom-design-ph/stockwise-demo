'use strict';
/* StockWise inventory demo: plain JavaScript, no server. Data is kept in this browser (localStorage). */

const KEY = 'stockwise-demo-v1';
const DAY = 86400000;

const TYPES = {
  cafe:        { label: 'Café',                    fnb: true,  locations: false, expiry: true },
  restaurant:  { label: 'Restaurant',              fnb: true,  locations: false, expiry: true },
  hotel:       { label: 'Hotel',                   fnb: false, locations: true,  expiry: false },
  supermarket: { label: 'Supermarket',             fnb: false, locations: false, expiry: true },
  warehouse:   { label: 'Warehouse / distributor', fnb: false, locations: true,  expiry: true }
};

const CURRENCIES = ['USD', 'EUR', 'GBP', 'AUD', 'CAD', 'NZD', 'AED', 'SAR', 'QAR', 'PHP', 'INR', 'SGD', 'MYR', 'IDR', 'THB', 'JPY', 'NGN', 'KES', 'ZAR', 'BRL', 'MXN'];
const LOCALES = [
  ['en-US', 'English (United States)'], ['en-GB', 'English (United Kingdom)'], ['en-AU', 'English (Australia)'],
  ['en-PH', 'English (Philippines)'], ['en-IN', 'English (India)'], ['en-AE', 'English (UAE)'],
  ['en-NG', 'English (Nigeria)'], ['de-DE', 'German number format'], ['fr-FR', 'French number format'],
  ['es-ES', 'Spanish number format'], ['pt-BR', 'Portuguese (Brazil) format'], ['ja-JP', 'Japanese format']
];

const MOVE_LABELS = { in: 'Stock in', out: 'Stock out', waste: 'Waste / damage', count: 'Stock count', sale: 'Sale', use: 'Used in recipe' };

const ROUTES = {
  dashboard: { title: 'Dashboard',        icon: '▦', render: viewDashboard },
  sell:      { title: 'Sell',             icon: '＄', render: viewSell },
  products:  { title: 'Products',         icon: '▤', render: viewProducts },
  stock:     { title: 'Stock in / out',   icon: '⇅', render: viewStock },
  recipes:   { title: 'Menu & recipes',   icon: '☕', render: viewRecipes, fnb: true },
  reorder:   { title: 'Reorder',          icon: '⟳', render: viewReorder },
  settings:  { title: 'Settings',         icon: '⚙', render: viewSettings }
};

const ui = { search: '', cat: '', moveFilter: '', preselect: '' };

let type = localStorage.getItem(KEY + ':current');
if (!TYPES[type]) type = 'cafe';
let state = loadState(type);

/* ---------- storage & seed ---------- */

function loadState(t) {
  try {
    const s = JSON.parse(localStorage.getItem(KEY + ':' + t));
    if (s && Array.isArray(s.products)) return s;
  } catch (e) { /* fall through to fresh sample data */ }
  return buildSeed(t);
}

function save() {
  try {
    localStorage.setItem(KEY + ':' + type, JSON.stringify(state));
    localStorage.setItem(KEY + ':current', type);
  } catch (e) {
    toast('Could not save in this browser (storage full or blocked).', true);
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

function buildSeed(t) {
  const s = SAMPLE[t];
  const r = rng(t.length * 9973 + 17);
  const now = Date.now();
  const st = {
    version: 1,
    settings: { businessName: s.name, currency: 'USD', locale: 'en-US', taxName: 'Sales tax', taxRate: 0, pricesIncludeTax: false },
    products: [], recipes: [], movements: [], sales: []
  };
  const byName = {};

  s.products.forEach((row, i) => {
    const [name, category, unit, cost, price, qty, reorder, supplier, location, expiryDays] = row;
    const p = {
      id: 'p' + (i + 1),
      sku: category.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() + '-' + (101 + i),
      barcode: Array.from({ length: 13 }, () => Math.floor(r() * 10)).join(''),
      name, category, unit, cost, price, qty, reorder, supplier,
      location: location || '',
      expiry: expiryDays != null ? isoDate(now + expiryDays * DAY) : ''
    };
    st.products.push(p);
    byName[name] = p;
  });

  (s.recipes || []).forEach((row, i) => {
    const [name, price, items] = row;
    st.recipes.push({ id: 'r' + (i + 1), name, price, items: items.map(([pn, q]) => ({ productId: byName[pn].id, qty: q })) });
  });

  // 14 days of sample sales and deliveries so the dashboard has something to show
  const sellables = [
    ...st.recipes.map(x => ({ kind: 'recipe', ref: x })),
    ...st.products.filter(p => p.price > 0).map(p => ({ kind: 'product', ref: p }))
  ];
  for (let d = 13; d >= 0; d--) {
    const dayStart = startOfDay(now) - d * DAY;
    sellables.forEach(({ kind, ref }) => {
      const q = Math.floor(r() * s.demand) + 1;
      const ts = dayStart + (8 + Math.floor(r() * 11)) * 3600000 + Math.floor(r() * 3600000);
      if (ts > now) return;
      const cost = kind === 'recipe' ? recipeCost(ref, st.products) * q : ref.cost * q;
      st.sales.push({ id: uid(), ts, name: ref.name, kind, refId: ref.id, qty: q, revenue: round2(ref.price * q), cost: round2(cost) });
      st.movements.push({ id: uid(), ts, type: 'sale', productId: kind === 'product' ? ref.id : null, name: ref.name, qty: -q, unit: kind === 'recipe' ? 'sold' : ref.unit, note: 'Sale', user: 'Staff' });
    });
    if (d % 4 === 1) {
      st.products.forEach((p, i) => {
        if (i % 3 !== d % 3) return;
        const q = Math.max(1, Math.round(p.reorder));
        st.movements.push({ id: uid(), ts: dayStart + 7.5 * 3600000, type: 'in', productId: p.id, name: p.name, qty: q, unit: p.unit, note: 'Delivery from ' + p.supplier, user: 'Manager' });
      });
    }
  }
  st.movements.sort((a, b) => b.ts - a.ts);
  return st;
}

/* ---------- helpers ---------- */

function $(sel, el) { return (el || document).querySelector(sel); }
function uid() { return 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function round2(n) { return Math.round(n * 100) / 100; }
function round3(n) { return Math.round(n * 1000) / 1000; }
function sum(list, key) { return list.reduce((a, x) => a + (x[key] || 0), 0); }
function startOfDay(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
function isoDate(ts) { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function parseIso(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); }
function daysUntil(iso) { return iso ? Math.round((parseIso(iso).getTime() - startOfDay(Date.now())) / DAY) : null; }

function money(n) {
  try { return new Intl.NumberFormat(state.settings.locale, { style: 'currency', currency: state.settings.currency }).format(n || 0); }
  catch (e) { return (n || 0).toFixed(2) + ' ' + state.settings.currency; }
}
function num(n) { try { return new Intl.NumberFormat(state.settings.locale, { maximumFractionDigits: 3 }).format(n || 0); } catch (e) { return String(n); } }
function pct(n) { try { return new Intl.NumberFormat(state.settings.locale, { style: 'percent', maximumFractionDigits: 1 }).format(n || 0); } catch (e) { return Math.round((n || 0) * 100) + '%'; } }
function when(ts) { try { return new Intl.DateTimeFormat(state.settings.locale, { dateStyle: 'medium', timeStyle: 'short' }).format(ts); } catch (e) { return new Date(ts).toLocaleString(); } }
function dateOnly(iso) { if (!iso) return ''; try { return new Intl.DateTimeFormat(state.settings.locale, { dateStyle: 'medium' }).format(parseIso(iso)); } catch (e) { return iso; } }
function weekday(ts) { try { return new Intl.DateTimeFormat(state.settings.locale, { weekday: 'short' }).format(ts); } catch (e) { return ''; } }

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

let toastTimer;
function toast(msg, bad) {
  const el = $('#toast');
  el.textContent = msg;
  el.className = 'show' + (bad ? ' bad' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ''; }, 3800);
}

/* ---------- routing & shell ---------- */

function currentRoute() {
  const r = location.hash.replace(/^#\/?/, '') || 'dashboard';
  const route = ROUTES[r];
  if (!route || (route.fnb && !TYPES[type].fnb)) return 'dashboard';
  return r;
}

function render() {
  const r = currentRoute();
  const route = ROUTES[r];
  $('#page-title').textContent = route.title;
  $('#biz-name').textContent = state.settings.businessName;
  $('#type-pill').textContent = TYPES[type].label;
  $('#type-switch').innerHTML = Object.entries(TYPES).map(([k, v]) => `<option value="${k}"${k === type ? ' selected' : ''}>${esc(v.label)}</option>`).join('');
  const links = Object.entries(ROUTES)
    .filter(([, v]) => !v.fnb || TYPES[type].fnb)
    .map(([k, v]) => `<a href="#/${k}"${k === r ? ' class="active" aria-current="page"' : ''}><span class="ic" aria-hidden="true">${v.icon}</span><span>${v.title}</span></a>`)
    .join('');
  $('#nav').innerHTML = links;
  $('#bottom-nav').innerHTML = links;
  $('#view').innerHTML = route.render();
  document.title = route.title + ' · StockWise demo';
}

function switchType(t) {
  if (!TYPES[t] || t === type) return;
  save();
  type = t;
  state = loadState(type);
  ui.search = ''; ui.cat = ''; ui.moveFilter = ''; ui.preselect = '';
  save();
  if (currentRoute() !== (location.hash.replace(/^#\/?/, '') || 'dashboard')) location.hash = '#/dashboard';
  render();
  toast('Switched to the ' + TYPES[t].label.toLowerCase() + ' demo');
}

/* ---------- dashboard ---------- */

function viewDashboard() {
  const t = TYPES[type];
  const P = state.products;
  const now = Date.now();
  const costVal = P.reduce((s, p) => s + Math.max(p.qty, 0) * p.cost, 0);
  const retailVal = P.filter(p => p.price > 0).reduce((s, p) => s + Math.max(p.qty, 0) * p.price, 0);
  const low = P.filter(p => p.qty <= p.reorder).sort((a, b) => a.qty / (a.reorder || 1) - b.qty / (b.reorder || 1));
  const since7 = startOfDay(now) - 6 * DAY;
  const s7 = state.sales.filter(s => s.ts >= since7);
  const rev7 = sum(s7, 'revenue'), cost7 = sum(s7, 'cost');
  const s30 = state.sales.filter(s => s.ts >= now - 30 * DAY);

  const agg = {};
  s30.forEach(s => { const a = agg[s.name] || (agg[s.name] = { name: s.name, qty: 0, revenue: 0 }); a.qty += s.qty; a.revenue += s.revenue; });
  const top = Object.values(agg).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  const maxRev = top.length ? top[0].revenue : 1;

  const days = [];
  for (let i = 6; i >= 0; i--) {
    const st = startOfDay(now) - i * DAY;
    days.push({ st, rev: state.sales.filter(s => s.ts >= st && s.ts < st + DAY).reduce((a, s) => a + s.revenue, 0) });
  }
  const maxDay = Math.max(1, ...days.map(d => d.rev));

  const moved = movedSet(14);
  const slow = P.filter(p => p.qty > 0 && !moved.has(p.id)).sort((a, b) => b.qty * b.cost - a.qty * a.cost).slice(0, 5);
  const expiring = t.expiry ? P.filter(p => p.expiry && p.qty > 0 && daysUntil(p.expiry) <= 7).sort((a, b) => a.expiry.localeCompare(b.expiry)) : [];

  const marginLabel = t.fnb ? 'Food & drink cost (7 days)' : 'Gross margin (7 days)';
  const marginValue = t.fnb ? (rev7 ? pct(cost7 / rev7) : '—') : (rev7 ? pct((rev7 - cost7) / rev7) : '—');

  return `
    <div class="kpis">
      <div class="kpi"><span>Stock value (at cost)</span><strong>${money(costVal)}</strong><small>${P.length} products</small></div>
      ${retailVal > 0 ? `<div class="kpi"><span>Stock value (selling price)</span><strong>${money(retailVal)}</strong><small>items sold as-is</small></div>` : ''}
      <div class="kpi"><span>Sales (last 7 days)</span><strong>${money(rev7)}</strong><small>${s7.reduce((a, s) => a + s.qty, 0)} items sold</small></div>
      <div class="kpi"><span>${marginLabel}</span><strong>${marginValue}</strong><small>${t.fnb ? 'lower is better' : 'after product cost'}</small></div>
      <a class="kpi ${low.length ? 'warn' : ''}" href="#/reorder"><span>Low / out of stock</span><strong>${low.length}</strong><small>${low.length ? 'tap to reorder →' : 'all good'}</small></a>
    </div>

    <div class="grid">
      <div class="card">
        <h2>Sales, last 7 days</h2>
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
        <a class="btn small" href="#/reorder">Open reorder list</a>` : '<p class="empty">Nothing below its reorder level.</p>'}
      </div>

      ${t.expiry ? `<div class="card">
        <h2>Expiring within 7 days</h2>
        ${expiring.length ? `<ul class="list">${expiring.slice(0, 6).map(p => `<li><span>${esc(p.name)}</span><span>${dateOnly(p.expiry)} ${expiryTag(p)}</span></li>`).join('')}</ul>` : '<p class="empty">Nothing expiring this week.</p>'}
      </div>` : ''}

      <div class="card">
        <h2>Slow movers (no use in 14 days)</h2>
        ${slow.length ? `<ul class="list">${slow.map(p => `<li><span>${esc(p.name)}</span><span>${money(p.qty * p.cost)} tied up</span></li>`).join('')}</ul>` : '<p class="empty">Everything is moving.</p>'}
      </div>
    </div>`;
}

/* ---------- sell ---------- */

function viewSell() {
  const t = TYPES[type];
  const items = [
    ...(t.fnb ? state.recipes.map(r => ({ kind: 'recipe', id: r.id, name: r.name, price: r.price, avail: canMake(r), unit: 'can make' })) : []),
    ...state.products.filter(p => p.price > 0).map(p => ({ kind: 'product', id: p.id, name: p.name, price: p.price, avail: p.qty, unit: p.unit + ' in stock' }))
  ];
  const today = state.sales.filter(s => s.ts >= startOfDay(Date.now())).sort((a, b) => b.ts - a.ts);
  const taxNote = state.settings.taxRate ? `${esc(state.settings.taxName)} ${pct(state.settings.taxRate)} ${state.settings.pricesIncludeTax ? 'included in prices' : 'added at checkout'}` : 'No tax set (see Settings)';
  return `
    <p class="hint">Record a sale and stock comes off automatically${t.fnb ? ', including every ingredient in the recipe' : ''}. ${taxNote}.</p>
    <div class="sell-grid">
      ${items.map(i => `
        <div class="sell-card ${i.avail <= 0 ? 'disabled' : ''}">
          <div><strong>${esc(i.name)}</strong><span class="price">${money(i.price)}</span></div>
          <small>${num(i.avail)} ${esc(i.unit)}</small>
          <div class="sell-row">
            <input type="number" min="1" step="1" value="1" id="q-${i.kind}-${i.id}" aria-label="Quantity of ${esc(i.name)}">
            <button class="btn primary" data-action="sell" data-kind="${i.kind}" data-id="${i.id}" ${i.avail <= 0 ? 'disabled' : ''}>Sell</button>
          </div>
        </div>`).join('') || '<p class="empty">Nothing has a selling price yet. Add one in Products.</p>'}
    </div>
    <div class="card">
      <h2>Today's sales · ${money(sum(today, 'revenue'))}</h2>
      ${today.length ? `<ul class="list">${today.slice(0, 12).map(s => `<li><span>${s.qty} × ${esc(s.name)}</span><span>${money(s.revenue)} · ${esc(when(s.ts))}</span></li>`).join('')}</ul>` : '<p class="empty">No sales yet today.</p>'}
    </div>`;
}

function doSell(kind, id, qty) {
  if (!(qty > 0) || Math.floor(qty) !== qty) return toast('Enter a whole quantity above 0.', true);
  const now = Date.now();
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
      state.movements.unshift({ id: uid(), ts: now, type: 'use', productId: p.id, name: p.name, qty: -used, unit: p.unit, note: `Used for ${qty} × ${r.name}`, user: 'You' });
    });
    name = r.name; gross = r.price * qty;
    const split = taxSplit(gross);
    state.sales.push({ id: uid(), ts: now, name, kind, refId: r.id, qty, revenue: round2(split.net), cost: round2(recipeCost(r) * qty) });
  } else {
    const p = prod(id);
    if (!p) return;
    if (p.qty < qty - 1e-9) return toast(`Only ${num(p.qty)} ${p.unit} of ${p.name} in stock.`, true);
    p.qty = round3(p.qty - qty);
    state.movements.unshift({ id: uid(), ts: now, type: 'sale', productId: p.id, name: p.name, qty: -qty, unit: p.unit, note: 'Sale', user: 'You' });
    name = p.name; gross = p.price * qty;
    const split = taxSplit(gross);
    state.sales.push({ id: uid(), ts: now, name, kind, refId: p.id, qty, revenue: round2(split.net), cost: round2(p.cost * qty) });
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
      <button class="btn" data-action="export-csv">Export CSV</button>
      <button class="btn primary" data-action="add-product">+ Add product</button>
    </div>
    <div id="prod-table">${productsTable()}</div>`;
}

function productsTable() {
  const t = TYPES[type];
  const q = ui.search.trim().toLowerCase();
  const list = state.products
    .filter(p => (!ui.cat || p.category === ui.cat) && (!q || [p.name, p.sku, p.barcode, p.supplier, p.location, p.category].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (!list.length) return '<p class="empty">No products match.</p>';
  return `<div class="table-wrap"><table>
    <thead><tr><th>Product</th><th>Category</th>${t.locations ? '<th>Location</th>' : ''}<th class="num">In stock</th><th class="num">Reorder at</th><th class="num">Cost</th><th class="num">Price</th><th class="num">Stock value</th>${t.expiry ? '<th>Expiry</th>' : ''}<th></th></tr></thead>
    <tbody>${list.map(p => { const [cls, lbl] = stockStatus(p); return `<tr>
      <td><strong>${esc(p.name)}</strong><small class="sub">${esc(p.sku)} · ${esc(p.barcode)}</small></td>
      <td>${esc(p.category)}</td>
      ${t.locations ? `<td>${esc(p.location)}</td>` : ''}
      <td class="num">${num(p.qty)} ${esc(p.unit)} <span class="tag ${cls}">${lbl}</span></td>
      <td class="num">${num(p.reorder)}</td>
      <td class="num">${money(p.cost)}</td>
      <td class="num">${p.price > 0 ? money(p.price) : '<span class="muted">n/a</span>'}</td>
      <td class="num">${money(Math.max(p.qty, 0) * p.cost)}</td>
      ${t.expiry ? `<td>${p.expiry ? dateOnly(p.expiry) + ' ' + expiryTag(p) : '<span class="muted">n/a</span>'}</td>` : ''}
      <td class="actions"><button class="btn small" data-action="quick-stock" data-id="${p.id}">Stock</button><button class="btn small" data-action="edit-product" data-id="${p.id}">Edit</button></td>
    </tr>`; }).join('')}</tbody></table></div>`;
}

function field(label, name, value, inputType, extra) {
  return `<label class="field"><span>${label}</span><input name="${name}" type="${inputType || 'text'}" value="${esc(value)}" ${extra || ''}></label>`;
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
  const first = form.querySelector('input:not([disabled]), select');
  if (first) first.focus();
}

function openProductForm(id) {
  const t = TYPES[type];
  const p = id ? prod(id) : { name: '', sku: '', barcode: '', category: '', unit: 'pcs', cost: 0, price: 0, qty: 0, reorder: 0, supplier: '', location: '', expiry: '' };
  if (!p) return;
  const cats = [...new Set(state.products.map(x => x.category))];
  const sups = [...new Set(state.products.map(x => x.supplier).filter(Boolean))];
  openModal(`
    <h2>${id ? 'Edit product' : 'Add product'}</h2>
    <div class="grid2">
      ${field('Name *', 'name', p.name, 'text', 'required maxlength="80"')}
      ${field('Category', 'category', p.category, 'text', 'list="cat-list" maxlength="40"')}
      ${field('SKU', 'sku', p.sku, 'text', 'maxlength="30"')}
      ${field('Barcode', 'barcode', p.barcode, 'text', 'inputmode="numeric" maxlength="30"')}
      ${field('Unit (pcs, kg, L, case…)', 'unit', p.unit, 'text', 'maxlength="15"')}
      ${field('Supplier', 'supplier', p.supplier, 'text', 'list="sup-list" maxlength="60"')}
      ${field('Cost price', 'cost', p.cost, 'number', 'min="0" step="any"')}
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
      ${id ? `<button type="button" class="btn danger" data-action="delete-product" data-id="${id}">Delete</button>` : ''}
      <span class="spacer"></span>
      <button type="button" class="btn" data-action="close-modal">Cancel</button>
      <button type="submit" class="btn primary">Save</button>
    </div>`, fd => {
    const name = (fd.get('name') || '').trim();
    if (!name) { toast('Name is required.', true); return false; }
    const n = k => { const v = parseFloat(fd.get(k)); return isFinite(v) && v >= 0 ? v : 0; };
    const data = {
      name,
      category: (fd.get('category') || '').trim() || 'General',
      sku: (fd.get('sku') || '').trim(),
      barcode: (fd.get('barcode') || '').trim(),
      unit: (fd.get('unit') || '').trim() || 'pcs',
      supplier: (fd.get('supplier') || '').trim(),
      cost: n('cost'), price: n('price'), reorder: n('reorder'),
      location: t.locations ? (fd.get('location') || '').trim() : (p.location || ''),
      expiry: t.expiry ? (fd.get('expiry') || '') : (p.expiry || '')
    };
    if (id) {
      Object.assign(p, data);
      toast('Saved ' + name);
    } else {
      const np = Object.assign({ id: uid(), qty: round3(n('qty')) }, data);
      if (!np.sku) np.sku = np.category.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() + '-' + (100 + state.products.length + 1);
      state.products.push(np);
      if (np.qty > 0) state.movements.unshift({ id: uid(), ts: Date.now(), type: 'in', productId: np.id, name: np.name, qty: np.qty, unit: np.unit, note: 'Opening stock', user: 'You' });
      toast('Added ' + name);
    }
    save(); render();
  });
}

function deleteProduct(id) {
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

function exportCsv() {
  const cols = ['sku', 'barcode', 'name', 'category', 'unit', 'qty', 'reorder', 'cost', 'price', 'supplier', 'location', 'expiry'];
  const cell = v => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = [cols.join(',')].concat(state.products.map(p => cols.map(c => cell(p[c])).join(','))).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = 'stockwise-products.csv';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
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
  const p = prod(pid);
  if (!p) return toast('Choose a product.', true);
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
  state.movements.unshift({ id: uid(), ts: Date.now(), type: kind, productId: p.id, name: p.name, qty: delta, unit: p.unit, note: note || defaults[kind], user: 'You' });
  save(); render();
  toast(`${MOVE_LABELS[kind]}: ${p.name} ${delta > 0 ? '+' : ''}${num(delta)} ${p.unit}. Now ${num(p.qty)}.`);
}

/* ---------- recipes ---------- */

function viewRecipes() {
  const recs = state.recipes;
  const avgFc = recs.length ? recs.reduce((a, r) => a + (r.price ? recipeCost(r) / r.price : 0), 0) / recs.length : 0;
  return `
    <div class="toolbar">
      <p class="hint">Each menu item lists its ingredients. Selling it deducts them from stock automatically. Average food cost: <strong>${pct(avgFc)}</strong> (most venues aim for 25–35%).</p>
      <span class="spacer"></span>
      <button class="btn primary" data-action="add-recipe">+ Add menu item</button>
    </div>
    <div class="recipe-grid">
      ${recs.map(r => {
        const c = recipeCost(r), fc = r.price ? c / r.price : 0;
        return `<div class="card recipe">
          <div class="card-head"><h2>${esc(r.name)}</h2><button class="btn small" data-action="edit-recipe" data-id="${r.id}">Edit</button></div>
          <div class="recipe-nums">
            <div><small>Price</small><strong>${money(r.price)}</strong></div>
            <div><small>Cost</small><strong>${money(c)}</strong></div>
            <div><small>Food cost</small><strong class="${fc > 0.35 ? 'neg' : 'pos'}">${pct(fc)}</strong></div>
            <div><small>Can make</small><strong>${num(canMake(r))}</strong></div>
          </div>
          <ul class="list small">${r.items.map(it => { const p = prod(it.productId); return `<li><span>${p ? esc(p.name) : '<em>missing</em>'}</span><span>${num(it.qty)} ${p ? esc(p.unit) : ''} · ${money(p ? p.cost * it.qty : 0)}</span></li>`; }).join('')}</ul>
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
  const r = id ? state.recipes.find(x => x.id === id) : { name: '', price: 0, items: [] };
  if (!r) return;
  openModal(`
    <h2>${id ? 'Edit menu item' : 'Add menu item'}</h2>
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
    const name = (fd.get('name') || '').trim();
    if (!name) { toast('Name is required.', true); return false; }
    const ids = fd.getAll('ing'), qtys = fd.getAll('ingqty');
    const items = [];
    ids.forEach((pid, i) => { const q = parseFloat(qtys[i]); if (pid && isFinite(q) && q > 0) items.push({ productId: pid, qty: q }); });
    if (!items.length) { toast('Add at least one ingredient with a quantity.', true); return false; }
    const price = Math.max(0, parseFloat(fd.get('price')) || 0);
    if (id) Object.assign(r, { name, price, items });
    else state.recipes.push({ id: uid(), name, price, items });
    save(); render();
    toast('Saved ' + name);
  });
}

function deleteRecipe(id) {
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
  const groups = lowBySupplier();
  const keys = Object.keys(groups).sort();
  if (!keys.length) return '<div class="card"><p class="empty">Nothing is at or below its reorder level. 🎉</p></div>';
  return `<p class="hint">Items at or below their reorder level, grouped by supplier. Suggested quantity brings stock back to twice the reorder level.</p>` +
    keys.map(k => {
      const list = groups[k];
      const total = list.reduce((a, p) => a + suggestedQty(p) * p.cost, 0);
      return `<div class="card">
        <div class="card-head"><h2>${esc(k)}</h2><span class="muted">Estimated ${money(total)}</span></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Product</th><th class="num">In stock</th><th class="num">Reorder at</th><th class="num">Suggested order</th><th class="num">Est. cost</th></tr></thead>
          <tbody>${list.map(p => { const [cls, lbl] = stockStatus(p); return `<tr><td>${esc(p.name)}</td><td class="num">${num(p.qty)} ${esc(p.unit)} <span class="tag ${cls}">${lbl}</span></td><td class="num">${num(p.reorder)}</td><td class="num"><strong>${num(suggestedQty(p))} ${esc(p.unit)}</strong></td><td class="num">${money(suggestedQty(p) * p.cost)}</td></tr>`; }).join('')}</tbody>
        </table></div>
        <div class="modal-actions">
          <button class="btn" data-action="copy-order" data-supplier="${esc(k)}">Copy order text</button>
          <button class="btn primary" data-action="receive" data-supplier="${esc(k)}">Mark as received</button>
        </div>
      </div>`;
    }).join('');
}

function receiveSupplier(sup) {
  const list = lowBySupplier()[sup] || [];
  if (!list.length) return;
  const now = Date.now();
  list.forEach(p => {
    const q = suggestedQty(p);
    p.qty = round3(p.qty + q);
    state.movements.unshift({ id: uid(), ts: now, type: 'in', productId: p.id, name: p.name, qty: q, unit: p.unit, note: 'Order received from ' + sup, user: 'You' });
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

/* ---------- settings ---------- */

function viewSettings() {
  const s = state.settings;
  return `
    <div class="card">
      <h2>Business settings</h2>
      <form id="settings-form" class="grid2">
        ${field('Business name', 'businessName', s.businessName, 'text', 'maxlength="60" required')}
        <label class="field"><span>Currency</span><select name="currency">${CURRENCIES.map(c => `<option${c === s.currency ? ' selected' : ''}>${c}</option>`).join('')}</select>
          <small>Changes the label only. Amounts are not converted.</small></label>
        <label class="field"><span>Number &amp; date format</span><select name="locale">${LOCALES.map(([v, l]) => `<option value="${v}"${v === s.locale ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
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
      <p>Inventory for cafés, restaurants, hotels, supermarkets and warehouses: stock in and out, recipes that deduct ingredients, low-stock alerts, expiry tracking, supplier reorders and reports. Works worldwide with any currency and tax setup.</p>
      <p class="muted">The full version adds secure staff logins, multiple branches, cloud backup and support.</p>
    </div>`;
}

function saveSettings(fd) {
  const s = state.settings;
  const name = (fd.get('businessName') || '').trim();
  if (!name) return toast('Business name is required.', true);
  const cur = fd.get('currency');
  const loc = fd.get('locale');
  const rate = parseFloat(fd.get('taxRate'));
  s.businessName = name;
  if (CURRENCIES.includes(cur)) s.currency = cur;
  if (LOCALES.some(([v]) => v === loc)) s.locale = loc;
  s.taxName = (fd.get('taxName') || '').trim() || 'Tax';
  s.taxRate = isFinite(rate) && rate >= 0 && rate <= 100 ? rate / 100 : 0;
  s.pricesIncludeTax = fd.get('pricesIncludeTax') === 'on';
  save(); render();
  toast('Settings saved.');
}

/* ---------- events ---------- */

document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const a = el.dataset.action, id = el.dataset.id;
  switch (a) {
    case 'add-product': openProductForm(); break;
    case 'edit-product': openProductForm(id); break;
    case 'delete-product': deleteProduct(id); break;
    case 'quick-stock': ui.preselect = id; if (location.hash === '#/stock') render(); else location.hash = '#/stock'; break;
    case 'close-modal': $('#modal').close(); break;
    case 'export-csv': exportCsv(); break;
    case 'sell': { const input = document.getElementById(`q-${el.dataset.kind}-${id}`); doSell(el.dataset.kind, id, parseFloat(input ? input.value : '1')); break; }
    case 'add-recipe': openRecipeForm(); break;
    case 'edit-recipe': openRecipeForm(id); break;
    case 'delete-recipe': deleteRecipe(id); break;
    case 'add-row': $('#rec-rows').insertAdjacentHTML('beforeend', recipeRow()); break;
    case 'remove-row': { const rows = document.querySelectorAll('.rec-row'); if (rows.length > 1) el.closest('.rec-row').remove(); break; }
    case 'receive': receiveSupplier(el.dataset.supplier); break;
    case 'copy-order': copyOrder(el.dataset.supplier); break;
    case 'reset-demo':
      if (confirm('Reset this demo business to the original sample data? Your changes to it will be lost.')) {
        state = buildSeed(type); save(); render(); toast('Demo data reset.');
      }
      break;
  }
});

document.addEventListener('input', e => {
  if (e.target.id === 'prod-search') { ui.search = e.target.value; $('#prod-table').innerHTML = productsTable(); }
});

document.addEventListener('change', e => {
  if (e.target.id === 'prod-cat') { ui.cat = e.target.value; $('#prod-table').innerHTML = productsTable(); }
  else if (e.target.id === 'move-filter') { ui.moveFilter = e.target.value; $('#move-table').innerHTML = movesTable(); }
  else if (e.target.id === 'type-switch') switchType(e.target.value);
});

document.addEventListener('submit', e => {
  if (e.target.id === 'stock-form') {
    e.preventDefault();
    const fd = new FormData(e.target);
    applyMovement(fd.get('product'), fd.get('kind'), parseFloat(fd.get('qty')), (fd.get('note') || '').trim());
  } else if (e.target.id === 'settings-form') {
    e.preventDefault();
    saveSettings(new FormData(e.target));
  }
});

window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

save();
render();
