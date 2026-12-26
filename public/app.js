import { readBackup, toCsv, zip } from './backup.js';
import catalog, { groups } from './catalog.js';
import { enhance } from './enhance.js';
import { PROMPT, alike, fold, match } from './match.js';
import { BIG, editPhoto, jpeg, loadImage } from './photo.js';
import { pricePage, range, wanted, worth } from './value.js';
import { view } from './viewer.js';

const RARE = 900_000, VERY_RARE = 150_000;
const COUNTRY = { AD: 'Andora', AT: 'Avstrija', BE: 'Belgija', CY: 'Ciper', DE: 'Nemčija', EE: 'Estonija', ES: 'Španija', FI: 'Finska', FR: 'Francija', GR: 'Grčija', HR: 'Hrvaška', IE: 'Irska', IT: 'Italija', LT: 'Litva', LU: 'Luksemburg', LV: 'Latvija', MC: 'Monako', MT: 'Malta', NL: 'Nizozemska', PT: 'Portugalska', SI: 'Slovenija', SK: 'Slovaška', SM: 'San Marino', VA: 'Vatikan' };
// Slike prvih 17 kovancev so lastnikove, zato veljajo le za zbirko, ki je bila z njimi napolnjena naenkrat.
const PICS = new Set(['SI-2025-1','DE-2014-1','SI-2023-1','DE-2021-1','GR-2017-2','DE-2006-1','DE-2019-2','IT-2013-1','FR-2024-1','IT-2012-1','SI-2022-1','SI-2026-1','DE-2025-2','IT-2006-1','BE-2012-1','DE-2017-1','SI-2024-1']);
// Napis na robu je pri vseh kovancih države enak; izjeme so zapisane v opisih kot e.
const TWOS = '2 ★ ★, šestkrat ponovljeno', ITALIAN = '2 ★, šestkrat ponovljeno';
const EDGE = { AD: TWOS, AT: '2 EURO ★★★, štirikrat ponovljeno', BE: TWOS, BG: 'БОЖЕ ПАЗИ БЪЛГАРИЯ (Bog čuvaj Bolgarijo)', CY: '2 ΕΥΡΩ 2 EURO, dvakrat ponovljeno', DE: 'EINIGKEIT UND RECHT UND FREIHEIT (enotnost in pravica in svoboda) in zvezni orel', EE: 'EESTI ○, dvakrat', ES: TWOS, FI: 'SUOMI FINLAND in tri levje glave', FR: TWOS, GR: 'ΕΛΛΗΝΙΚΗ ΔΗΜΟΚΡΑΤΙΑ ★ (Helenska republika)', HR: 'O LIJEPA O DRAGA O SLATKA SLOBODO (Ivan Gundulić, Dubravka)', IE: TWOS, IT: ITALIAN, LT: 'LAISVĖ ★ VIENYBĖ ★ GEROVĖ ★ (svoboda, enotnost, blaginja)', LU: TWOS, LV: 'DIEVS ★ SVĒTĪ ★ LATVIJU ★ (Bog, blagoslovi Latvijo)', MC: TWOS, MT: '2 ✠ ✠, šestkrat ponovljeno', NL: 'GOD ★ ZIJ ★ MET ★ ONS ★ (Bog z nami)', PT: 'sedem gradov in pet grbov', SI: 'SLOVENIJA •', SK: 'SLOVENSKÁ REPUBLIKA, dve zvezdi in lipov list', SM: ITALIAN, VA: ITALIAN };
const MINTS = { A: 'Berlin', D: 'München', F: 'Stuttgart', G: 'Karlsruhe', J: 'Hamburg' }; // črke nemških kovnic
const byId = new Map(catalog.map(c => [c.id, c]));
const groupOf = new Map(Object.entries(groups).flatMap(([g, { ids }]) => ids.map(id => [id, g])));
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

let items = {}, open = null, edits = 0, trail = [], redraw = null; // open: kovanec na zaslonu; edits: spremembe zbirke; trail: vrstni red za listanje; redraw: osveži seznam na začetni strani
const filter = { q: '', c: '' };
const device = { // kar si zapomni ta naprava: ključ in kopija zbirke
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch { /* zasebno okno */ } },
};
const setItems = d => { items = d.items; edits++; device.set('zbirka', items); };

const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  key: icon('<circle cx="8" cy="15" r="5"/><path d="M11.5 11.5 20 3M16 7l3 3"/>'),
  camera: icon('<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>'),
  image: icon('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 5-4 3 2 4-5 5 5"/>'),
  back: icon('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  box: icon('<path d="M8 20V5M4.5 8.5 8 5l3.5 3.500M16 4v15M12.5 15.5 16 19l3.5-3.5"/>'),
  down: icon('<path d="M12 4v11M7 10.5 12 15.500l5-5M4 20h16"/>'),
  up: icon('<path d="M12 16V5M7 9.5 12 4.500l5 5M4 20h16"/>'),
  paste: icon('<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5a3 3 0 0 1 6 0v2H9zM9 13h6M9 17h4"/>'),
  copy: icon('<rect x="9" y="9" width="11" height="12" rx="2"/><path d="M5 15H4V5a2 2 0 0 1 2-2h9v2"/>'),
  find: icon('<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>'),
  set: icon('<circle cx="9.5" cy="14.5" r="6"/><path d="M11 4.600a6 6 0 1 1 8.5 8"/>'),
  yes: icon('<path d="m5 12.5 4.5 4.500L19 7.5"/>'),
  plus: icon('<path d="M12 5v14M5 12h14"/>'),
  next: icon('<path d="m9 6 6 6-6 6"/>'),
  prev: icon('<path d="m15 6-6 6 6 6"/>'),
  open: icon('<path d="m6 9 6 6 6-6"/>'),
};

const title = c => c.t.replace(/ \(skupna[^)]*\)$/, ''); // da so izdaje skupne, pove podskupina
const place = c => `${COUNTRY[c.c]}, ${c.y}`;
const flag = c => `<img class="flag" alt="" src="/flags/${c}.svg">`;
const own = l => l.filter(c => items[c.id]).length;
const meter = (n, all) => `<span class="meter"><i data-p="${all && n / all * 100}"></i></span>`, fill = root => root.querySelectorAll('[data-p]').forEach(i => { i.style.width = `${i.dataset.p}%`; }); // CSP ne dovoli sloga v HTML
const tier = c => c.m != null && c.m <= VERY_RARE ? 'Zelo redek' : c.m != null && c.m < RARE ? 'Redek' : '';
const first17 = () => { const n = {}; for (const id of PICS) if (items[id] && !items[id].imported) n[items[id].added] = (n[items[id].added] || 0) + 1; return Object.values(n).some(k => k >= 10); };
const mine = c => items[c.id]?.photo || (items[c.id] && !items[c.id].imported && PICS.has(c.id) && first17() ? `/coins/${c.id}.jpg` : '');
const shown = c => !!c.o || !!items[c.id]; // brez slike kovanca ni mogoče iskati, zato ga ne omenjamo; najde ga le Claudov odgovor
const share = g => { const { ids } = groups[g]; return `${ids.filter(id => items[id]).length}/${ids.length}`; };
const countries = Object.entries(COUNTRY).filter(([k]) => catalog.some(c => c.c === k)).sort((a, b) => a[1].localeCompare(b[1], 'sl'));

function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3500); }

async function api(path, body) {
  let r;
  const headers = { authorization: 'Bearer ' + encodeURIComponent(device.get('kljuc') || '') };
  try { r = await fetch('/api/' + path, body ? { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(body) } : { headers }); }
  catch { throw Object.assign(new Error('Ni povezave z internetom.'), { offline: true }); }
  const d = await r.json().catch(() => ({ error: 'Strežnik ne odgovarja.' }));
  if (r.status === 401) login();
  if (!r.ok) throw new Error(d.error || 'Napaka.');
  return d;
}

/* Okno za kratka vprašanja in izbire */
const sheet = $('#sheet');
const openSheet = html => { sheet.innerHTML = html; if (!sheet.open) { sheet.returnValue = ''; sheet.showModal(); } };
const CANCEL = '<button class="btn alt" data-do="close">Prekliči</button>';
const ask = (question, yes, text = '') => new Promise(done => {
  openSheet(`<h2>${question}</h2>${text && `<p class="mute">${text}</p>`}<button class="btn" data-do="yes">${yes}</button>${CANCEL}`);
  sheet.onclose = () => { sheet.onclose = null; done(sheet.returnValue === 'yes'); };
});
const option = (what, svg, name, text = '') => `<button class="option" data-do="${what}">${svg}<span><b>${name}</b>${text && `<small>${text}</small>`}</span></button>`;

/* Premikanje med zasloni. Vsak zaslon je zapisan v zgodovini, zato deluje tudi vračanje s potegom ali tipko za nazaj. */
history.scrollRestoration = 'manual';
const face = id => open === id ? $('.hero .disc') : $(`#list [data-coin="${id}"] .disc`);
const small = () => $('#fab').classList.toggle('small', !!open && scrollY > 160); // med branjem je zeleni gumb manjši
function show(s, morph) { // morph: kovanec, ki se ob prehodu gladko poveča ali pomanjša
  const paint = () => {
    for (const d of document.querySelectorAll('dialog[open]')) d.close();
    open = redraw = null;
    app.className = s.v;
    $('#fab').hidden = s.v === 'check';
    ({ coin, group, check }[s.v] || home)(s);
    fill(app);
    scrollTo(0, s.top || 0); small();
    const back = s.v !== 'coin' && morph && face(morph)?.getBoundingClientRect(); // po listanju se vrni k zadnjemu kovancu
    if (back && (back.top < 70 || back.bottom > innerHeight)) face(morph).scrollIntoView({ block: 'center' });
  };
  const el = morph && face(morph);
  if (!el || !document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) return paint();
  el.style.viewTransitionName = 'kovanec';
  let to;
  const t = document.startViewTransition(() => { el.style.viewTransitionName = ''; paint(); to = face(morph); if (to) to.style.viewTransitionName = 'kovanec'; });
  t.ready.catch(() => {});
  t.finished.catch(() => {}).then(() => { if (to) to.style.viewTransitionName = ''; });
}
const leave = () => history.replaceState({ ...history.state, top: scrollY, q: $('#reply')?.value }, '');
function go(s, morph) { leave(); s = { ...s, n: (history.state?.n || 0) + 1 }; history.pushState(s, ''); show(s, morph); }
function goBack() { if (history.state?.n) return history.back(); history.replaceState({ v: 'home' }, ''); show(history.state, open); }
addEventListener('popstate', e => { if (device.get('kljuc')) show(e.state || { v: 'home' }, !e.hasUAVisualTransition && (open || e.state?.id)); });

function login() {
  open = null;
  $('#fab').hidden = true;
  app.className = 'login';
  app.innerHTML = `<div class="fan" aria-hidden="true">${['FR-2024-1', 'SI-2022-1', 'IT-2006-1'].map(id => `<img alt="" src="/official/big/${id}.webp">`).join('')}</div>
    <h1>Kovanci</h1><form id="login"><label for="k">Tvoj ključ</label><input id="k" type="password" name="k" autocomplete="current-password" minlength="6" required autofocus><button class="btn">Odpri zbirko</button></form>
    <p class="mute">Prvič tu? Izmisli si ključ z vsaj 6 znaki. Z njim odpreš svojo zbirko na vsaki napravi.</p>`;
}

/* Kovanci in podskupine v mreži */
const mark = (html, name) => `<span class="mark" title="${name}">${html}</span>`;
function tile(c, caption = '') {
  const it = items[c.id], my = mine(c), g = groupOf.get(c.id), src = c.o ? `/official/${it ? 'big/' : ''}${c.id}.webp` : my, name = esc(`${title(c)}, ${place(c)}`);
  const marks = !it ? '' : (g && !caption ? mark(I.set + share(g), esc(groups[g].t)) : '') + (it.qty > 1 ? mark(`${it.qty}×`, 'Število kosov') : '');
  return `<button class="tile${it ? '' : ' ghost'}" data-coin="${c.id}" title="${name}" aria-label="${name}${it ? '' : ', še nimaš'}${my ? ', s tvojo sliko' : ''}${it?.qty > 1 ? `, kosov: ${it.qty}` : ''}"><span class="disc">${src ? `<img alt="" loading="lazy" src="${esc(src)}">` : `<span class="none">${esc(title(c))}</span>`}</span>${my && it ? `<span class="own" title="Imaš svojo sliko">${I.camera}</span>` : ''}${marks && `<span class="marks">${marks}</span>`}${caption && `<span class="cap">${caption}</span>`}</button>`;
}
function stack(g, ids) {
  const own = !!items[ids[0]], name = esc(groups[g].t), pics = ids.filter(id => byId.get(id).o).slice(0, 3);
  return `<button class="tile stack${own ? '' : ' ghost'}" data-group="${g}" title="${name}" aria-label="${name}, podskupina, imaš ${share(g).replace('/', ' od ')}">${pics.map(id => `<span class="disc"><img alt="" loading="lazy" src="/official/${id}.webp"></span>`).join('')}<span class="marks">${mark(I.set + share(g), name)}</span></button>`;
}
// Za vsak kovanec vrne ploščico. Kovance iste podskupine zloži v kup na mestu prvega. Lastne zloži le, če imajo isti motiv, sicer bi skril različne slike.
function tiles(list) {
  const by = {}, done = new Set();
  for (const c of list) { const g = groupOf.get(c.id); if (g && (!items[c.id] || groups[g].same)) (by[g] ||= []).push(c.id); }
  return list.map(c => {
    const g = groupOf.get(c.id);
    if (!by[g] || by[g].length < 2) return tile(c);
    return done.has(g) ? '' : (done.add(g), stack(g, by[g]));
  });
}

// Išče po državi, letu, naslovu in drugih imenih, tudi v drugem sklonu.
const texts = new Map(catalog.map(c => { const t = fold(`${COUNTRY[c.c]} ${c.y} ${c.t} ${c.w || ''} ${groups[groupOf.get(c.id)]?.t || ''}`); return [c.id, [t, t.split(/[^\p{L}\d]+/u)]]; }));
function find(q, land = '') {
  const words = fold(q).split(/\s+/).filter(Boolean);
  return catalog.filter(c => shown(c) && (!land || c.c === land) && words.every(w => { const [t, l] = texts.get(c.id); return t.includes(w) || l.some(x => alike(x, w)); }))
    .sort((a, b) => b.y - a.y || a.c.localeCompare(b.c));
}

// Vrednost zbirke: od nominalne do ocene za nerabljene kovance.
function total(list) {
  let low = 0, high = 0, more = '';
  for (const c of list) { const n = items[c.id].qty, [a, b] = range(c) || [2, 2]; low += 2 * n; high += (b ?? a) * n; if (!b) more = ' in več'; }
  return `vredno ${low}–${Math.round(high).toLocaleString('sl')} €${more}`;
}
const ORDERS = { y: 'Leto', c: 'Država', m: 'Redkost' };
const RARITY = [[VERY_RARE, 'Zelo redki'], [RARE, 'Redki'], [Infinity, 'Pogostejši']];
// Manjkajoči po izbranem vrstnem redu: [naslov, ploščice].
function sections(want, by, all) {
  const split = (keys, of, name, cells) => keys.map(k => [name(k), cells(want.filter(c => of(c) === k))]);
  if (by === 'm') {
    want.sort((a, b) => (a.m ?? 1e12) - (b.m ?? 1e12));
    return split(RARITY.map(x => x[1]), c => RARITY.find(x => (c.m ?? 1e12) <= x[0])[1], k => k, l => l.map(c => tile(c)));
  }
  if (by === 'c' && !filter.c) return split(countries.map(x => x[0]), c => c.c, k => { const l = find(filter.q, k); return `${flag(k)}${COUNTRY[k]}<small>${own(l)}/${l.length}</small>`; }, tiles);
  const cells = new Map(tiles(want).map((html, i) => [want[i], html]));
  return all ? split([...new Set(want.map(c => c.y))], c => c.y, k => k, l => l.map(c => cells.get(c))) : [['', [...cells.values()]]];
}
function home() {
  const order = () => device.get('red') || 'y';
  app.innerHTML = `<header class="bar"><h1>Moja zbirka</h1><button class="tool" data-do="backup" aria-label="Izvoz in uvoz">${I.box}<span>Izvoz in uvoz</span></button><button class="tool" data-do="key" aria-label="Zamenjaj ključ">${I.key}<span>Zamenjaj ključ</span></button></header>
    <div class="progress" id="count"></div>
    <div class="filters"><label class="find">${I.find}<input id="q" type="search" aria-label="Išči po zbirki" placeholder="Išči" value="${esc(filter.q)}"></label><button id="land" data-do="lands"></button></div><div id="list"></div>`;
  const draw = redraw = () => {
    const r = find(filter.q, filter.c), have = r.filter(c => items[c.id]), want = r.filter(c => !items[c.id]), all = !filter.q.trim() && !filter.c, by = order();
    $('#count').innerHTML = `<p><b>${have.length}</b> od ${r.length}</p>${meter(have.length, r.length)}${have.length ? `<p title="Od nominalne vrednosti do ocene za nerabljene kovance">${total(have)}</p>` : ''}`;
    $('#land').innerHTML = `${filter.c ? flag(filter.c) : ''}<span>${COUNTRY[filter.c] || 'Vse države'}</span>${I.open}`;
    $('#list').innerHTML = !r.length ? '<p class="empty">Ni zadetkov.</p>'
      : (have.length ? `<div class="grid">${tiles(have).join('')}</div>` : all ? '<p class="empty">Tapni kovanec, ki ga imaš, in ga dodaj.</p>' : '')
      + (want.length ? `<div class="want"><h2>Še iščem <small>${want.length}</small></h2>${want.length > 6 ? `<div class="versions" role="radiogroup" aria-label="Razvrsti">${Object.entries(ORDERS).filter(([k]) => k !== 'c' || !filter.c).map(([k, v]) => `<label><input type="radio" name="red" value="${k}" ${k === by || (by === 'c' && filter.c && k === 'y') ? 'checked' : ''}>${v}</label>`).join('')}</div>` : ''}</div>`
        + sections(want, by, all).map(([name, cells]) => [name, cells.join('')]).filter(x => x[1]).map(([name, html]) => `${name && `<h3>${name}</h3>`}<div class="grid small">${html}</div>`).join('') : '');
    fill(app);
  };
  $('#q').oninput = e => { filter.q = e.target.value; draw(); };
  $('#list').onchange = e => { const y = scrollY; device.set('red', e.target.value); draw(); scrollTo(0, y); $('#list [name=red]:checked').focus({ preventScroll: true }); };
  draw();
}
function pickLand() {
  const one = (k, name, l) => `<button data-land="${k}" ${k === filter.c ? 'aria-current="true"' : ''}>${k ? flag(k) : `<span class="flag all">€</span>`}<span><b>${name}</b><small>${own(l)}/${l.length}</small></span>${meter(own(l), l.length)}</button>`;
  openSheet(`<div class="lands">${one('', 'Vse države', find(''))}${countries.map(([k, v]) => one(k, v, find('', k))).join('')}</div>${CANCEL}`);
  fill(sheet);
}

function group({ id: g }) {
  const { t, same, ids } = groups[g], list = ids.map(id => byId.get(id)).filter(shown), years = list.map(c => c.y), n = ids.filter(id => items[id]).length;
  if (same) list.sort((a, b) => COUNTRY[a.c].localeCompare(COUNTRY[b.c], 'sl'));
  app.innerHTML = `${bar()}<h1>${esc(t)}</h1><p class="mute">${same ? `Isti motiv v različnih državah, ${years[0]}` : `${flag(list[0].c)}${COUNTRY[list[0].c]}, serija ${Math.min(...years)}–${Math.max(...years)}`}</p>
    <div class="progress"><p><b>${n}</b> od ${ids.length}</p>${meter(n, ids.length)}</div>
    <div id="list"><div class="grid">${list.map(c => tile(c, same ? flag(c.c) + COUNTRY[c.c] : `<b>${c.y}</b> ${esc(title(c))}`)).join('')}</div></div>`;
}
const bar = (t = '', more = '') => `<header class="bar"><button class="round" data-do="back" aria-label="Nazaj">${I.back}</button>${t && `<h1>${t}</h1>`}${more}</header>`;

// Velike slike naložimo šele na strani kovanca in si jih zapomnimo do zaprtja.
const larges = new Map(), largeKey = id => id + items[id]?.large, largeOf = id => larges.get(largeKey(id));
async function loadLarge(id) {
  const k = largeKey(id);
  try { larges.set(k, (await api(`photo?id=${id}&v=${items[id].large}`)).photo); } catch { return; } // ostane mala slika
  const img = open === id && k === largeKey(id) && $('#mine img');
  if (img) img.src = larges.get(k);
}

// Besedila so po letih v ločenih datotekah, da se naloži le potrebno. Skupni del skupnih izdaj je zapisan pod '*'.
const infos = new Map();
const link = (url, text, label = '') => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer"${label && ` aria-label="${label}"`}>${esc(text)}</a>`;
// Vsaka nemška kovnica ima svojo ceno, zato izbereš črko s kovanca.
const prices = (c, p) => c.c === 'DE' ? `<span>Preveri trenutno ceno: katera črka je na kovancu?</span><span class="mints">${Object.entries(MINTS).map(([k, city]) => link(pricePage(c, p?.[k]), k, `Cena kovanca s črko ${k}, ${city}`)).join('')}</span>` : link(pricePage(c, p), 'Preveri trenutno ceno');
const part = (name, html) => html ? `<h2>${name}</h2>${html}` : '', folded = (name, html) => html ? `<details><summary>${name}</summary>${html}</details>` : '';
const paragraphs = l => (l || []).map(p => `<p>${esc(p)}</p>`).join(''), bullets = l => l?.length ? `<ul>${l.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : '';
async function about(c) {
  if (!infos.has(c.y)) { try { const r = await fetch(`/info/${c.y}.json`); if (r.ok) infos.set(c.y, await r.json()); } catch { /* brez interneta */ } }
  if (open !== c.id) return;
  const all = infos.get(c.y), own = all?.[c.id], i = own?.j ? { ...all['*'], ...own, z: [...own.z || [], ...all['*'].z] } : own;
  if (!i) { $('#about').innerHTML = all ? '' : '<p class="mute">Zgodba se naloži, ko bo na voljo internet.</p>'; return; }
  if (i.p) $('#price').innerHTML = prices(c, i.p);
  $('#about').innerHTML = part('Zgodba', paragraphs(i.s)) + part('Zanimivosti', bullets(i.z)) + '<div class="folds">' + folded('Na kaj bodi pozoren', bullets(i.n)) + folded('Kaj je na kovancu', paragraphs(i.d && [i.d]))
    + folded('Podrobnosti', `<dl class="facts">${[['Izdan', i.t], ['Avtor', i.a], ['Kovnica', i.k], ['Serija', i.r], ['Napovedana naklada', i.m?.toLocaleString('sl')], ['Napis na robu', i.e || EDGE[c.c]], ['Mere', 'premer 25,75 mm, debelina 2,20 mm, masa 8,5 g']].filter(x => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`)
    + folded('Viri', `<p>${[...i.v || [], ['ECB, slika in opis', `https://www.ecb.europa.eu/euro/coins/comm/html/comm_${c.y}.sl.html`]].map(([t, u]) => link(u, t)).join('<br>')}</p><p class="mute">Vsebina Wikipedije je na voljo pod licenco CC BY-SA 4.0.</p>`) + '</div>';
}

function coin({ id, asked, ids }) { // asked: prišel si s strani Preveri; ids: drugi možni kovanci
  const c = byId.get(id), it = items[id], t = tier(c), my = it ? largeOf(id) || mine(c) : '', g = groupOf.get(id);
  const rarer = Math.floor(catalog.filter(x => x.m > c.m).length / catalog.length * 100), others = ids?.filter(x => x !== id);
  const [cls, svg, says] = it ? ['have', I.yes, 'Tega že imaš'] : t ? ['rare', I.plus, `Vzemi, ${t.toLowerCase()} je`] : ['take', I.plus, 'Vzemi, tega še nimaš'];
  const picture = (src, alt) => `<button class="zoom disc" aria-label="${alt} čez cel zaslon"><img alt="${alt}" src="${esc(src)}"></button>`;
  const near = asked ? [] : around(id), arrow = (to, what, svg, name) => `<button class="round" data-do="${what}" aria-label="${name}" ${to ? '' : 'disabled'}>${svg}</button>`;
  app.innerHTML = `${bar('', near.length ? `<span class="steps">${arrow(near[0], 'prev', I.prev, 'Prejšnji kovanec')}${arrow(near[1], 'next', I.next, 'Naslednji kovanec')}</span>` : '')}${asked ? `<div class="verdict ${cls}" role="status">${svg}<b>${says}</b></div>` : ''}
    <div class="coin"><div class="left">
      <div class="hero${it ? ' pair' : ''}"><figure>${c.o ? picture(`/official/big/${id}.webp`, 'Uradna slika') : '<span class="disc"><span class="none">Uradne slike še ni</span></span>'}${it ? '<figcaption>Original</figcaption>' : ''}</figure>
        ${!it ? '' : `<figure id="mine">${my ? `${picture(my, 'Moja slika')}<figcaption>Moja</figcaption><span class="links"><button class="link" data-do="adjust">Uredi</button><button class="link" data-do="photo">Zamenjaj</button></span>` : `<button class="disc add" data-do="photo">${I.camera}<b>Dodaj svojo sliko</b></button>`}</figure>`}</div>
      <div class="act">${it ? `<div class="qty"><span>${I.yes}V zbirki</span><button data-delta="-1" aria-label="Odstrani kos">−</button><b aria-label="Število kosov">${it.qty}</b><button data-delta="1" aria-label="Dodaj kos">+</button></div>` : '<button class="btn go" data-delta="1">Dodaj v zbirko</button>'}
        ${asked && others?.length ? '<button class="btn alt" data-do="others">Ni pravi kovanec?</button>' : ''}</div>
    </div><div class="right">
      <div class="name"><h1>${esc(title(c))}</h1><p class="mute"><span>${flag(c.c)}${place(c)}</span>${t ? `<span class="chip">${t}</span>` : ''}</p></div>
      <div class="data"><dl><div><dt>Naklada</dt><dd>${c.m == null ? 'ni znana' : c.m.toLocaleString('sl')}</dd>${rarer >= 50 ? `<small>redkejši od ${rarer} % drugih</small>` : ''}</div>
        <div><dt>Vrednost</dt><dd>${worth(c).replace('približno ', '')}</dd><small>${c.m == null ? 'naklada ni znana' : wanted(c) ? 'ocena, zelo iskan' : 'ocena za nerabljenega'}</small></div></dl><div id="price">${prices(c)}</div></div>
      ${g ? `<section class="set"><button class="set-head" data-group="${g}"><span><b>${esc(groups[g].t)}</b><small>${groups[g].same ? 'Isti motiv v drugih državah' : 'Serija'}</small></span><span class="share">${share(g)}${I.next}</span></button>
        <div class="strip">${groups[g].ids.map(x => byId.get(x)).filter(shown).map(x => `<button class="mini${items[x.id] ? '' : ' ghost'}" data-coin="${x.id}" ${x === c ? 'aria-current="true"' : ''} title="${esc(`${title(x)}, ${place(x)}`)}" aria-label="${esc(`${title(x)}, ${place(x)}${items[x.id] ? '' : ', še nimaš'}`)}"><span class="disc"><img alt="" loading="lazy" src="${x.o ? `/official/${x.id}.webp` : esc(mine(x))}"></span><small>${groups[g].same ? COUNTRY[x.c] : x.y}</small></button>`).join('')}</div></section>` : ''}
      <section id="about"></section>
    </div></div>`;
  open = id;
  if (c.o) $('.hero .disc').style.background = `center/cover url(/official/${id}.webp)`; // mala slika je že naložena, velika pride čeznjo
  const now = $('.strip [aria-current]');
  if (now) now.parentNode.scrollLeft = now.offsetLeft - now.parentNode.offsetLeft - now.parentNode.clientWidth / 2 + now.offsetWidth / 2;
  if (it?.large && !largeOf(id)) loadLarge(id);
  about(c);
  for (const n of near) if (n && byId.get(n).o) new Image().src = `/official/big/${n}.webp`; // da je listanje gladko
}

/* Listanje: poteg vstran, puščici ali tipki. Vrstni red je tak kot na seznamu, s katerega si prišel. */
function around(id) {
  if (!trail.includes(id)) { const all = find(''); trail = [...all.filter(c => items[c.id]), ...all.filter(c => !items[c.id])].map(c => c.id); }
  const i = trail.indexOf(id);
  return i < 0 ? [] : [trail[i - 1], trail[i + 1]];
}
const calm = matchMedia('(prefers-reduced-motion:reduce)');
let stepping = false;
async function step(by, from = 0) {
  const id = around(open)[by > 0 ? 1 : 0], body = $('.coin>.coin');
  const slide = (el, a, b, ms) => el.animate([a, b].map(([x, opacity]) => ({ transform: `translateX(${x}px)`, opacity })), { duration: calm.matches ? 0 : ms, easing: 'ease-out', fill: 'forwards' }).finished.catch(() => {});
  if (!id || stepping) return;
  stepping = true;
  const pressed = document.activeElement?.dataset.do;
  await slide(body, [from, 1], [from - by * 90, 0], 110);
  stepping = false;
  if (!body.isConnected) return; // medtem si zaprl stran
  history.replaceState({ ...history.state, id, asked: 0, ids: undefined }, '');
  coin(history.state);
  scrollTo(0, 0);
  if (['prev', 'next'].includes(pressed)) $(`.steps [data-do=${pressed}]`)?.focus({ preventScroll: true });
  const now = $('.coin>.coin');
  slide(now, [by * 90, 0], [0, 1], 200).then(() => now.getAnimations().forEach(a => a.cancel()));
}
let drag = null; // poteg s prstom
app.addEventListener('touchstart', e => {
  const t = e.touches[0];
  drag = open && !history.state.asked && e.touches.length === 1 && t.clientX > 28 && t.clientX < innerWidth - 28 && !e.target.closest('.strip') ? { x: t.clientX, y: t.clientY, dx: 0 } : null; // ob robu je poteg za nazaj
}, { passive: true });
app.addEventListener('touchmove', e => {
  if (!drag) return;
  const dx = e.touches[0].clientX - drag.x, dy = e.touches[0].clientY - drag.y;
  if (!drag.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; } if (Math.abs(dx) < 12) return; drag.on = true; }
  if (e.cancelable) e.preventDefault(); // poteg je naš: brskalnik ne drsi in ne požre naslednjega dotika
  drag.dx = around(open)[dx < 0 ? 1 : 0] ? dx : dx / 4; // na koncu seznama se upre
  $('.coin>.coin').style.transform = `translateX(${drag.dx}px)`;
}, { passive: false });
const drop = e => {
  const d = drag; drag = null;
  if (!d?.on || !open) return;
  $('.coin>.coin').style.transform = '';
  if (e.type === 'touchend' && Math.abs(d.dx) > 56 && !stepping) step(d.dx < 0 ? 1 : -1, d.dx); else $('.coin>.coin').animate([{ transform: `translateX(${d.dx}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
};
app.addEventListener('touchend', drop); app.addEventListener('touchcancel', drop);
document.addEventListener('keydown', e => { if (open && !history.state.asked && !document.querySelector('dialog[open]') && ['ArrowLeft', 'ArrowRight'].includes(e.key) && !e.altKey && !e.metaKey && !e.ctrlKey) { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); } });

/* Preveri: prilepi Claudov odgovor ali poišči ročno */
const row = c => `<button class="row" data-coin="${c.id}">${c.o || mine(c) ? `<img alt="" loading="lazy" src="${esc(c.o ? `/official/${c.id}.webp` : mine(c))}">` : `<span class="none">${c.c}</span>`}<span><b>${esc(title(c))}</b><small>${flag(c.c)}${place(c)}</small></span>${items[c.id] ? `<span class="has">${I.yes}Imaš</span>` : I.next}</button>`;
const labelled = t => /\b(drzava|motiv|vrsta|country|design)\s*:/.test(fold(t));
const note = t => { $('#result').innerHTML = `<p class="note" role="status">${t}</p>`; };
function check({ q = '', ids, says }) {
  app.innerHTML = `${bar('Preveri kovanec')}
    <button class="paste" data-do="paste">${I.paste}<b>Prilepi Claudov odgovor</b></button>
    <label class="find">${I.find}<textarea id="reply" rows="1" aria-label="Ali poišči: država, leto, motiv" placeholder="Ali poišči: država, leto, motiv" enterkeyhint="search">${esc(q)}</textarea></label>
    <div id="result"></div>
    <details id="help" ${device.get('navodilo') ? '' : 'open'}><summary>Kako dobim odgovor?</summary><ol>
      <li><b>Pripravi pogovor</b><span>Kopiraj navodilo in ga pošlji Claudu v nov pogovor. To narediš samo enkrat.</span><button class="btn alt" data-do="copy">${I.copy}Kopiraj navodilo</button><pre hidden>${esc(PROMPT)}</pre></li>
      <li><b>Pošlji sliko kovanca</b><span>Vedno v isti pogovor, brez besedila.</span></li>
      <li><b>Kopiraj Claudov odgovor</b><span>Vrni se sem in tapni »Prilepi Claudov odgovor«.</span></li></ol></details>`;
  const field = $('#reply');
  const search = () => {
    if (!field.value.trim()) { $('#result').innerHTML = ''; return; }
    const r = find(field.value);
    $('#result').innerHTML = r.length ? r.slice(0, 40).map(row).join('') + (r.length > 40 ? `<p class="mute">Še ${r.length - 40}. Dopiši kakšno besedo.</p>` : '') : '<p class="empty">Ni zadetkov.</p>';
  };
  let wait;
  field.oninput = () => {
    if (!field.isConnected) return;
    clearTimeout(wait);
    history.replaceState({ ...history.state, ids: undefined }, '');
    // Nekatere tipkovnice prilepijo odgovor vrstico za vrstico, zato počakamo na celega.
    if (labelled(field.value)) wait = setTimeout(() => field.isConnected && recognise(field.value), 80); else search();
  };
  field.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); field.blur(); } };
  if (ids) $('#result').innerHTML = `<h2>${says}</h2>${ids.map(id => row(byId.get(id))).join('')}`; else search();
  if (matchMedia('(hover:hover)').matches) field.focus();
}
function recognise(text) {
  const { status, confident, candidates: ids } = match(text, catalog);
  $('#reply').value = '';
  if (status === 'match') device.set('navodilo', 1); // pogovor je že pripravljen
  if (confident) return go({ v: 'coin', id: ids[0], asked: 1, ids });
  if (status !== 'match') return note({ regular: '<b>Navaden kovanec.</b> Ni za zbirko.', common_side: '<b>To je skupna stran.</b> Slikaj drugo.', none: '<b>Tega kovanca ne najdem.</b> Poišči ga zgoraj po državi, letu ali motivu.' }[status]);
  history.replaceState({ ...history.state, ids, says: 'Kateri je pravi?', q: '' }, '');
  check(history.state);
}
async function paste() {
  let t;
  try { t = await navigator.clipboard.readText(); } catch { $('#reply').focus(); return note('Pridrži prst v polju zgoraj in izberi <b>Prilepi</b>.'); }
  if ($('#reply')) t.trim() ? recognise(t) : note('Najprej kopiraj Claudov odgovor.');
}
// Na računalniku zadošča Ctrl+V kjer koli na strani Preveri.
document.addEventListener('paste', e => { const t = e.clipboardData?.getData('text') || ''; if ($('#reply') && (labelled(t) || e.target.id !== 'reply') && t.trim()) { e.preventDefault(); recognise(t); } });

async function copyPrompt() {
  device.set('navodilo', 1);
  try { await navigator.clipboard.writeText(PROMPT); toast('Kopirano. Prilepi v nov pogovor s Claudom.'); }
  catch { const p = $('#help pre'); p.hidden = false; getSelection().selectAllChildren(p); toast('Kopiraj označeno besedilo.'); }
}

/* Moja slika */
const officialOf = id => loadImage(byId.get(id).o && `/official/big/${id}.webp`);
async function adjustPhoto() {
  const id = open;
  if (items[id]?.large && !largeOf(id)) await loadLarge(id);
  if (open !== id) return;
  // Brez velike slike ne urejamo, sicer bi jo prepisala mala.
  if (items[id]?.large && !largeOf(id)) return toast('Slike ni mogoče naložiti. Poskusi znova.');
  const [img, official] = await Promise.all([loadImage($('#mine img').src), officialOf(id)]);
  if (!img) return toast('Slike ni mogoče odpreti. Poskusi znova.');
  const pick = await editPhoto({ better: img, official });
  if (pick && (pick.view.deg || pick.view.x || pick.view.y || pick.view.zoom !== 1)) await storePhoto(id, pick);
}
async function addPhoto(id, file) {
  toast('Izboljšujem sliko.');
  await new Promise(r => setTimeout(r, 50)); // da se obvestilo izriše pred računanjem
  let pick;
  try { pick = await editPhoto({ ...await enhance(file), official: await officialOf(id) }); }
  catch (e) { console.error(e); return toast('Slike ni mogoče odpreti. Poskusi znova.'); }
  if (pick) await storePhoto(id, pick);
}
async function storePhoto(id, { image, view }) {
  toast('Shranjujem sliko.');
  try {
    setItems(await api('collection', { id, delta: 0, photo: jpeg(image, 240, .8, view), large: jpeg(image, BIG, .93, view) }));
    toast('Slika je shranjena.');
    if (open === id) coin(history.state);
  } catch (err) { toast(err.offline ? 'Brez interneta slike ni mogoče shraniti.' : err.message); }
}

/* Izvoz in uvoz */
function working(text, i, n) {
  openSheet(`<h2>${text}</h2>${meter(i, n)}<p class="mute">${i} od ${n}</p>`);
  fill(sheet);
}
const toBytes = async url => {
  if (url.startsWith('data:')) return Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), ch => ch.charCodeAt(0));
  const r = await fetch(url);
  if (!r.ok) throw new Error('Slike ni mogoče naložiti.');
  return new Uint8Array(await r.arrayBuffer());
};
async function exportAll() {
  const list = catalog.filter(c => items[c.id]).sort((a, b) => a.c.localeCompare(b.c) || a.y - b.y), n = list.length, files = [], todo = [...list];
  if (!n) { sheet.close(); return toast('Zbirka je še prazna.'); }
  let done = 0;
  working('Pripravljam datoteko', 0, n);
  const worker = async () => {
    for (let c; (c = todo.shift());) {
      const my = items[c.id].large ? (await api(`photo?id=${c.id}&v=${items[c.id].large}`)).photo : mine(c);
      if (my) files.push({ name: `slike/${c.id}.jpg`, data: await toBytes(my) });
      if (c.o) files.push({ name: `uradne/${c.id}-uradna.webp`, data: await toBytes(`/official/big/${c.id}.webp`) });
      working('Pripravljam datoteko', ++done, n);
    }
  };
  try {
    await Promise.all([worker(), worker(), worker()]);
    const csv = toCsv(list.map(c => [c.id, items[c.id].qty, items[c.id].added, COUNTRY[c.c], c.y, title(c), mine(c) ? 'da' : 'ne']));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(zip([{ name: 'zbirka.csv', data: new TextEncoder().encode(csv) }, ...files.sort((a, b) => a.name < b.name ? -1 : 1)]));
    a.download = `kovanci-${new Date().toLocaleDateString('sv')}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    toast('Datoteka je pripravljena.');
  } catch (err) { todo.length = 0; toast(err.offline ? 'Za izvoz potrebuješ internet.' : `Izvoz ni uspel. ${err.message}`); } // nepopolne datoteke ne ponudimo
  sheet.close();
}
async function photoFrom(data) {
  const type = data[0] === 0xff && data[1] === 0xd8 ? 'image/jpeg' : '', blob = new Blob([data], { type }), url = URL.createObjectURL(blob);
  const img = await loadImage(url);
  URL.revokeObjectURL(url);
  if (!img) throw new Error('Slike ni mogoče odpreti.');
  let from = img;
  const w = img.naturalWidth, h = img.naturalHeight, side = Math.min(w, h);
  if (Math.abs(w - h) > 2) { from = document.createElement('canvas'); from.width = from.height = side; from.getContext('2d').drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, side, side); }
  // Izvožena slika se vrne nespremenjena; drugo sliko pripravimo znova.
  const same = type && from === img && w <= BIG && data.length < 3_200_000 && await new Promise(done => { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(blob); });
  return { photo: jpeg(from, 240, .8), large: same || jpeg(from, BIG, .93) };
}
async function importFiles(files) {
  let data;
  try { data = await readBackup(files, byId); } catch (err) { return toast(err.message); }
  const { rows, photos, unknown } = data;
  for (const id of photos.keys()) if (!rows.has(id) && !items[id]) rows.set(id, { qty: 1 }); // slika brez vrstice v tabeli
  if (!rows.size && !photos.size) return toast('V datoteki ni kovancev.');
  if (!await ask('Uvozim zbirko?', 'Uvozi', `Kovancev: ${rows.size}, slik: ${photos.size}${unknown ? `, neznanih: ${unknown}` : ''}. Drugi kovanci v tvoji zbirki ostanejo.`)) return;
  const failed = [];
  let i = 0, end = 'Zbirka je uvožena.';
  try {
    working('Uvažam', 0, photos.size || 1);
    if (rows.size) setItems(await api('collection', { items: [...rows].map(([id, x]) => ({ id, ...x })) }));
    for (const [id, bytes] of photos) {
      try { setItems(await api('collection', { id, delta: 0, ...await photoFrom(bytes) })); }
      catch (err) { if (err.offline) throw err; failed.push(id); }
      working('Uvažam', ++i, photos.size);
    }
    if (failed.length) end = `Uvoženo, brez slik: ${failed.join(', ')}.`;
  } catch (err) { end = err.offline ? 'Povezava je prekinjena. Uvozi isto datoteko še enkrat.' : err.message; }
  sheet.close();
  larges.clear();
  show(history.state || { v: 'home' });
  toast(end);
}

async function changeQty(b) {
  const id = open, delta = +b.dataset.delta;
  if (delta < 0 && items[id].qty === 1 && !await ask('Odstranim kovanec iz zbirke?', 'Odstrani', mine(byId.get(id)) ? 'Odstranjena bo tudi tvoja slika.' : '')) return;
  b.disabled = true;
  try {
    setItems(await api('collection', { id, delta }));
    history.replaceState({ ...history.state, asked: 0 }, '');
    const y = scrollY;
    if (open === id) { coin(history.state); scrollTo(0, y); }
    const g = groupOf.get(id), first = delta > 0 && items[id].qty === 1;
    if (first && open === id) { $('.hero .disc').classList.add('new'); navigator.vibrate?.(12); }
    toast(first && g && groups[g].ids.every(x => items[x]) ? `Podskupina je polna: ${groups[g].t}!` : first ? `Dodano. V zbirki imaš ${own(catalog)} od ${catalog.filter(shown).length}.` : delta > 0 ? 'Dodano v zbirko.' : 'Odstranjeno iz zbirke.');
  } catch (err) { b.disabled = false; toast(err.offline ? 'Brez interneta zbirke ni mogoče spremeniti.' : err.message); }
}

const actions = {
  back: goBack, prev: () => step(-1), next: () => step(1), lands: pickLand, paste, copy: copyPrompt, adjust: adjustPhoto,
  check: () => go({ v: 'check' }),
  others: () => { const { ids, id } = history.state; go({ v: 'check', ids: ids.filter(x => x !== id), says: 'Kateri je pravi?' }); },
  // Telefon: kamera ali galerija. Računalnik: takoj izbira datoteke.
  photo: () => { matchMedia('(pointer:coarse)').matches ? openSheet(option('camera', I.camera, 'Slikaj zdaj') + option('gallery', I.image, 'Izberi iz galerije') + CANCEL) : $('#gallery').click(); },
  camera: () => { sheet.close(); $('#camera').click(); },
  gallery: () => { sheet.close(); $('#gallery').click(); },
  backup: () => openSheet(option('export', I.down, 'Izvozi', 'Tabela in vse slike v eni datoteki ZIP') + option('import', I.up, 'Uvozi', 'Izberi izvoženo datoteko') + CANCEL),
  export: exportAll,
  import: () => { sheet.close(); $('#backup').click(); },
  key: async () => { if (!await ask('Zamenjam ključ?', 'Zamenjaj', 'Zbirka ostane shranjena pod sedanjim ključem.')) return; device.set('kljuc', null); device.set('zbirka', null); items = {}; larges.clear(); filter.q = filter.c = ''; trail = []; history.replaceState({ v: 'home' }, ''); login(); },
  close: () => sheet.close(''), yes: () => sheet.close('yes'),
};
document.addEventListener('click', e => {
  if (e.target === sheet && !sheet.querySelector('.meter')) return sheet.close(''); // dotik ob oknu
  const b = e.target.closest('button');
  if (!b) return;
  const { do: what, coin: id, group: g, delta, land } = b.dataset;
  if (land != null) { filter.c = land; sheet.close(''); redraw?.(); scrollTo(0, 0); }
  else if (id) { if (b.closest('.grid,.strip')) trail = b.closest('.strip') ? groups[groupOf.get(id)].ids.filter(x => shown(byId.get(x))) : [...document.querySelectorAll('#list [data-coin]')].map(x => x.dataset.coin); if (id !== open) go({ v: 'coin', id, asked: b.classList.contains('row') ? 1 : 0, ids: b.classList.contains('row') ? history.state?.ids : undefined }, b.classList.contains('tile') && id); }
  else if (g) go({ v: 'group', id: g });
  else if (delta) changeQty(b);
  else if (what) actions[what]?.();
});

addEventListener('scroll', small, { passive: true });

// Povečava z miško ob prehodu čez sliko; klik ali dotik odpre cel zaslon.
document.addEventListener('pointermove', e => {
  const z = e.pointerType === 'mouse' && e.target.closest?.('.zoom');
  if (!z) return;
  const r = z.getBoundingClientRect(), at = (v, a, n) => Math.max(0, Math.min(100, (v - a) / n * 100)) + '%';
  z.firstElementChild.style.transformOrigin = `${at(e.clientX, r.left, r.width)} ${at(e.clientY, r.top, r.height)}`;
});
document.addEventListener('click', e => { const z = e.target.closest('.zoom'), all = [...document.querySelectorAll('.hero .zoom')]; if (z) view(all.map(x => x.firstElementChild), all.indexOf(z)); });
document.addEventListener('submit', async e => {
  if (e.target.id !== 'login') return; // okno za izbiro slike se zapre samo
  e.preventDefault();
  const k = new FormData(e.target).get('k').trim();
  if (k.length < 6) return toast('Ključ naj ima vsaj 6 znakov.');
  const b = e.target.querySelector('.btn'); b.disabled = true; b.textContent = 'Odpiram …';
  device.set('kljuc', k); device.set('zbirka', null); await start();
});
for (const id of ['#camera', '#gallery']) $(id).onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f && open) addPhoto(open, f); };
$('#backup').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) importFiles(f); };

/* Zagon: najprej pokaži zbirko, shranjeno na napravi, potem jo v ozadju uskladi s strežnikom. */
function refresh() { // brez motenja tega, kar pravkar počneš
  if (document.querySelector('dialog[open]')) return;
  if (redraw) return redraw();
  if (open || history.state.v === 'group') { const y = scrollY; ({ coin, group })[history.state.v](history.state); fill(app); scrollTo(0, y); }
}
let synced = 0;
async function sync() {
  const before = edits, d = await api('collection');
  synced = Date.now();
  if (before !== edits) return d; // medtem si zbirko spremenil, odgovor je že star
  const changed = JSON.stringify(d.items) !== JSON.stringify(items);
  setItems(d);
  if (changed) refresh();
  return d;
}
async function start() {
  if (!device.get('kljuc')) return login();
  const first = () => { if (!history.state?.v) history.replaceState({ v: 'home' }, ''); show(history.state); }, saved = device.get('zbirka');
  if (saved) { items = saved; first(); }
  try {
    if (saved) return void await sync();
    const d = await api('collection'); synced = Date.now(); setItems(d); first();
    if (d.isNew) toast('S tem ključem še ni zbirke, zato je prazna.');
  } catch (e) {
    if (saved) return toast(e.offline ? 'Brez interneta: prikazana je shranjena zbirka.' : e.message);
    if ($('#login') || e.offline) { login(); return toast(e.message); }
    app.innerHTML = `<h1>Ni uspelo</h1><p>${esc(e.message)}</p>`;
  }
}
if ('serviceWorker' in navigator) {
  const old = navigator.serviceWorker.controller, busy = () => document.querySelector('dialog[open]') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName);
  const ready = navigator.serviceWorker.register('/sw.js').catch(() => {});
  // Nova različica je naložena: stran se zamenja sama, razen če ravno kaj vpisuješ ali urejaš.
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (old && !busy()) { leave(); location.reload(); } });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || Date.now() - synced < 60_000 || !device.get('kljuc') || !synced) return;
    sync().catch(() => {}); // sprememba z druge naprave
    ready.then(r => r?.update()).catch(() => {});
  });
}
start();
