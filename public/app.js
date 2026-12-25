import catalog from './catalog.js';
import { enhance, turnBetween } from './enhance.js';
import { PROMPT, alike, fold, match } from './match.js';
import { pricePage, wanted, worth } from './value.js';

const RARE = 900_000, VERY_RARE = 150_000;
const COUNTRY = { AD: 'Andora', AT: 'Avstrija', BE: 'Belgija', CY: 'Ciper', DE: 'Nemčija', EE: 'Estonija', ES: 'Španija', FI: 'Finska', FR: 'Francija', GR: 'Grčija', HR: 'Hrvaška', IE: 'Irska', IT: 'Italija', LT: 'Litva', LU: 'Luksemburg', LV: 'Latvija', MC: 'Monako', MT: 'Malta', NL: 'Nizozemska', PT: 'Portugalska', SI: 'Slovenija', SK: 'Slovaška', SM: 'San Marino', VA: 'Vatikan' };
// Slike prvih 17 kovancev so lastnikove, zato veljajo le za zbirko, ki je bila z njimi napolnjena naenkrat.
const PICS = new Set(['SI-2025-1','DE-2014-1','SI-2023-1','DE-2021-1','GR-2017-2','DE-2006-1','DE-2019-2','IT-2013-1','FR-2024-1','IT-2012-1','SI-2022-1','SI-2026-1','DE-2025-2','IT-2006-1','BE-2012-1','DE-2017-1','SI-2024-1']);
// Napis na robu je pri vseh kovancih države enak; izjeme so zapisane v opisih kot e.
const TWOS = '2 ★ ★, šestkrat ponovljeno', ITALIAN = '2 ★, šestkrat ponovljeno';
const EDGE = { AD: TWOS, AT: '2 EURO ★★★, štirikrat ponovljeno', BE: TWOS, BG: 'БОЖЕ ПАЗИ БЪЛГАРИЯ (Bog čuvaj Bolgarijo)', CY: '2 ΕΥΡΩ 2 EURO, dvakrat ponovljeno', DE: 'EINIGKEIT UND RECHT UND FREIHEIT (enotnost in pravica in svoboda) in zvezni orel', EE: 'EESTI ○, dvakrat', ES: TWOS, FI: 'SUOMI FINLAND in tri levje glave', FR: TWOS, GR: 'ΕΛΛΗΝΙΚΗ ΔΗΜΟΚΡΑΤΙΑ ★ (Helenska republika)', HR: 'O LIJEPA O DRAGA O SLATKA SLOBODO (Ivan Gundulić, Dubravka)', IE: TWOS, IT: ITALIAN, LT: 'LAISVĖ ★ VIENYBĖ ★ GEROVĖ ★ (svoboda, enotnost, blaginja)', LU: TWOS, LV: 'DIEVS ★ SVĒTĪ ★ LATVIJU ★ (Bog, blagoslovi Latvijo)', MC: TWOS, MT: '2 ✠ ✠, šestkrat ponovljeno', NL: 'GOD ★ ZIJ ★ MET ★ ONS ★ (Bog z nami)', PT: 'sedem gradov in pet grbov', SI: 'SLOVENIJA •', SK: 'SLOVENSKÁ REPUBLIKA, dve zvezdi in lipov list', SM: ITALIAN, VA: ITALIAN };
const MINTS = { A: 'Berlin', D: 'München', F: 'Stuttgart', G: 'Karlsruhe', J: 'Hamburg' }; // črke nemških kovnic
const byId = new Map(catalog.map(c => [c.id, c]));
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

let items = {}, tab = 'mine', photo = null, thumb = null, last = null, filter = { q: '', c: '' }, reply = '', loose = false, open = null, top = 0; // open: kovanec, ki je na zaslonu; top: kje na seznamu si bil
const device = { // kar si zapomni ta naprava: ključ in kopija zbirke
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch { /* zasebno okno */ } },
};

const mintage = m => m == null ? 'naklada ni znana' : m >= 1e6 ? `${(m / 1e6).toLocaleString('sl', { maximumFractionDigits: 1 })} mio kosov` : `${m.toLocaleString('sl')} kosov`;
const tier = c => c.m != null && c.m <= VERY_RARE ? 'Zelo redek' : c.m != null && c.m < RARE ? 'Redek' : '';
const first17 = () => { const n = {}; for (const id of PICS) if (items[id]) n[items[id].added] = (n[items[id].added] || 0) + 1; return Object.values(n).some(k => k >= 10); };
const mine = c => items[c.id]?.photo || (items[c.id] && PICS.has(c.id) && first17() ? `/coins/${c.id}.jpg` : '');
const pic = c => {
  const src = mine(c) || (c.o ? `/official/${c.id}.webp` : '');
  return src ? `<img class="pic" alt="" loading="lazy" src="${esc(src)}">` : `<div class="pic" aria-hidden="true">${c.c}</div>`;
};
const row = c => `<button class="row" data-coin="${c.id}">${pic(c)}<div><b>${esc(c.t)}</b><small>${COUNTRY[c.c]} ${c.y}, ${mintage(c.m)}</small></div>${items[c.id]?.qty > 1 ? `<span class="tag have">${items[c.id].qty}×</span>` : !items[c.id] && tier(c) ? `<span class="tag rare">${tier(c)}</span>` : ''}</button>`;

const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const KEY = icon('<circle cx="8" cy="15" r="5"/><path d="M11.5 11.5 20 3M16 7l3 3"/>'), CAMERA = icon('<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>');
const heading = t => `<header class="top"><h1>${t}</h1><button class="key" data-do="logout">${KEY}Zamenjaj ključ</button></header>`;

// Moja zbirka: samo velike slike. Uradna je ostrejša, svojo vidiš na strani kovanca. Kovanci, ki jih še nimaš, so sence.
const shown = c => !!c.o || !!items[c.id]; // brez slike kovanca ni mogoče iskati, zato ga ne omenjamo; najde ga le Claudov odgovor
const ghost = c => { const name = esc(`${c.t}, ${COUNTRY[c.c]} ${c.y}`); return `<button class="tile ghost" data-coin="${c.id}" aria-label="${name}, še nimaš" title="${name}"><img alt="" loading="lazy" src="/official/${c.id}.webp"></button>`; };
const tile = c => {
  const src = c.o ? `/official/big/${c.id}.webp` : mine(c), name = esc(`${c.t}, ${COUNTRY[c.c]} ${c.y}`), n = items[c.id].qty, bare = !mine(c);
  return `<button class="tile" data-coin="${c.id}" aria-label="${name}${n > 1 ? `, ${n} kosov` : ''}${bare ? ', brez moje slike' : ''}" title="${name}">${src ? `<img alt="" loading="lazy" src="${esc(src)}">` : `<div class="none">${name}</div>`}${n > 1 ? `<span class="tag have">${n}×</span>` : ''}${bare ? `<span class="bare">${CAMERA}</span>` : ''}</button>`;
};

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

function login() {
  $('#nav').hidden = true;
  app.innerHTML = `<h1>Kovanci</h1><form id="login"><label>Ključ<input type="password" name="k" autocomplete="current-password" minlength="6" required autofocus></label><button class="btn">Odpri</button></form>
    <p class="mute">Vsak ključ odpre svojo zbirko, na kateri koli napravi. Nov ključ začne novo zbirko, zato izberi nekaj, kar veš samo ti, vsaj 6 znakov.</p>`;
}

// Išče po državi, letu, naslovu in drugih imenih, tudi v drugem sklonu.
const texts = new Map(catalog.map(c => { const t = fold(`${COUNTRY[c.c]} ${c.y} ${c.t} ${c.w || ''}`); return [c.id, [t, t.split(/[^\p{L}\d]+/u)]]; }));
const finds = (c, w) => { const [t, l] = texts.get(c.id); return t.includes(w) || l.some(x => alike(x, w)); };

function render() {
  open = null;
  $('#nav').hidden = false;
  document.querySelectorAll('#nav button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (tab === 'scan') {
    app.innerHTML = `${heading('Ali ga že imam?')}<p class="mute">Pošlji sliko v svoj pogovor s Claudom in odgovor prilepi sem.</p>
      <textarea id="reply" rows="6" aria-label="Claudov odgovor" placeholder="DRŽAVA: SI&#10;LETO: 2025&#10;MOTIV: …">${esc(reply)}</textarea>
      <button class="btn" data-do="recognise">Poišči kovanec</button>
      ${photo ? `<img class="shot" alt="Tvoja slika" src="${photo}">` : ''}
      <button class="btn alt" data-do="gallery">${photo ? 'Zamenjaj sliko' : 'Dodaj sliko za zbirko (neobvezno)'}</button><button class="btn alt" data-do="search">Poišči ročno</button>
      <details id="prompt"><summary>Prva nastavitev pogovora s Claudom</summary><p>Začni nov pogovor, pošlji to navodilo in pogovor označi z zvezdico. Potem vanj pošiljaš samo še slike.</p>
        <button class="btn alt" data-do="copy">Kopiraj navodilo</button><pre>${esc(PROMPT)}</pre></details>`;
    $('#reply').oninput = e => { reply = e.target.value; if (e.inputType === 'insertFromPaste' && reply.trim()) recognise(); };
    return;
  }
  const all = catalog.filter(shown), list = all.filter(c => tab !== 'missing' || !items[c.id]);
  const n = Object.keys(items).length, bare = catalog.filter(c => items[c.id] && !mine(c)).length;
  const head = { mine: ['Moja zbirka', n ? `${n} različnih od ${all.length}` : 'Zbirka je še prazna. Tapni kovanec, ki ga imaš, in ga dodaj.'], missing: ['Manjkajo mi', `${all.length - n} kovancev, najredkejši na vrhu`], search: ['Poišči kovanec', 'Vpiši državo, leto ali motiv.'] }[tab];
  app.innerHTML = `${heading(head[0])}<p class="mute">${head[1]}</p>${tab === 'mine' && bare ? `<p class="mute legend"><span class="bare">${CAMERA}</span>Brez moje slike: ${bare}</p>` : ''}<div class="filters"><input id="q" type="search" aria-label="Iskanje" placeholder="Išči" value="${esc(filter.q)}">
    <select id="c" aria-label="Država"><option value="">Vse</option>${Object.entries(COUNTRY).sort((a, b) => a[1].localeCompare(b[1], 'sl')).map(([k, v]) => `<option value="${k}" ${k === filter.c ? 'selected' : ''}>${v}</option>`).join('')}</select></div><div id="list"></div>`;
  const draw = () => {
    const words = fold(filter.q).split(/\s+/).filter(Boolean);
    let r = list.filter(c => (!filter.c || c.c === filter.c) && words.every(w => finds(c, w)));
    r = tab === 'missing' ? r.sort((a, b) => (a.m ?? 1e12) - (b.m ?? 1e12)) : r.sort((a, b) => b.y - a.y || a.c.localeCompare(b.c));
    $('#list').classList.toggle('grid', tab === 'mine' && r.length > 0);
    if (tab === 'mine' && r.length) {
      const have = r.filter(c => items[c.id]), want = r.filter(c => !items[c.id]);
      $('#list').innerHTML = have.map(tile).join('') + (want.length ? `<h2>Še iščem: ${want.length}</h2>${want.map(ghost).join('')}` : '');
      return;
    }
    $('#list').innerHTML = r.slice(0, 150).map(row).join('') + (r.length > 150 ? `<p class="mute">Še ${r.length - 150}. Zoži iskanje.</p>` : r.length ? '' : '<p class="mute">Ni zadetkov.</p>');
  };
  $('#q').oninput = e => { filter.q = e.target.value; draw(); };
  $('#c').onchange = e => { filter.c = e.target.value; draw(); };
  draw();
}

// Velike slike naložimo šele na strani kovanca in si jih zapomnimo do zaprtja.
const larges = new Map(), largeKey = id => id + items[id]?.large, largeOf = id => larges.get(largeKey(id));
async function loadLarge(id) {
  const k = largeKey(id);
  try { larges.set(k, (await api(`photo?id=${id}&v=${items[id].large}`)).photo); } catch { return; } // ostane mala slika
  const img = open === id && k === largeKey(id) && $('.pair figure:last-child img');
  if (img) img.src = larges.get(k);
}

// Besedila so po letih v ločenih datotekah, da se naloži le potrebno. Skupni del skupnih izdaj je zapisan pod '*'.
const infos = new Map();
const link = (url, text, label = '') => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer"${label && ` aria-label="${label}"`}>${esc(text)}</a>`;
// Vsaka nemška kovnica ima svojo ceno, zato izbereš črko s kovanca.
const prices = (c, p) => c.c === 'DE' ? `Preveri trenutno ceno, izberi črko na kovancu:<span class="mints">${Object.entries(MINTS).map(([k, city]) => link(pricePage(c, p?.[k]), k, `Cena kovanca s črko ${k}, ${city}`)).join('')}</span>` : link(pricePage(c, p), 'Preveri trenutno ceno');
const part = (title, html) => html ? `<h2>${title}</h2>${html}` : '';
const paragraphs = l => (l || []).map(p => `<p>${esc(p)}</p>`).join(''), bullets = l => l?.length ? `<ul>${l.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : '';
async function about(c) {
  if (!infos.has(c.y)) { try { const r = await fetch(`/info/${c.y}.json`); if (r.ok) infos.set(c.y, await r.json()); } catch { /* brez interneta */ } }
  if (open !== c.id) return;
  const all = infos.get(c.y), own = all?.[c.id], i = own?.j ? { ...all['*'], ...own, z: [...own.z || [], ...all['*'].z] } : own;
  $('#issued').textContent = i?.t || (all ? 'ni podatka' : 'ni povezave');
  if (i?.p) $('#price').innerHTML = prices(c, i.p);
  if (i?.m) $('#made').insertAdjacentHTML('beforeend', `<small>Napovedanih je bilo ${i.m.toLocaleString('sl')}.</small>`);
  $('#about').innerHTML = !i ? '' : part('Zgodba', paragraphs(i.s)) + part('Zanimivosti', bullets(i.z)) + part('Na kovancu', paragraphs(i.d && [i.d])) + part('Na kaj bodi pozoren', bullets(i.n))
    + part('Podrobnosti', `<dl class="facts">${[['Avtor', i.a], ['Kovnica', i.k], ['Serija', i.r], ['Napis na robu', i.e || EDGE[c.c]], ['Mere', 'premer 25,75 mm, debelina 2,20 mm, masa 8,5 g']].filter(x => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`)
    + `<p class="mute sources">Viri: ${[...i.v || [], ['ECB', `https://www.ecb.europa.eu/euro/coins/comm/html/comm_${c.y}.sl.html`]].map(([t, u]) => link(u, t)).join(', ')}. Vsebina Wikipedije je na voljo pod licenco CC BY-SA 4.0.</p><button class="btn alt" data-do="back">Nazaj</button>`;
}

function coin(id) {
  const c = byId.get(id), it = items[id], t = tier(c), my = it ? largeOf(id) || mine(c) || photo : photo;
  const rarer = Math.floor(catalog.filter(x => x.m > c.m).length / catalog.length * 100);
  const [cls, title, text] = it ? ['have', 'Že imaš', it.qty > 1 ? `Doma imaš ${it.qty} kose.` : 'Doma imaš en kos.']
    : t ? ['rare', `Nimaš, ${t.toLowerCase()}`, 'Potrudi se zanj.'] : ['take', 'Nimaš, vzemi', 'Zamenjaj ga za svoja 2 €.'];
  app.innerHTML = `<div class="verdict ${cls}" role="status"><h1>${title}</h1><p>${text}</p></div>
    <div class="pair">
      <figure>${c.o ? `<button class="zoom" aria-label="Uradna slika čez cel zaslon"><img alt="Uradna slika kovanca" src="/official/big/${id}.webp"></button>` : '<div class="none">Uradne slike še ni</div>'}<figcaption>Original${c.o ? '<small>Vir: ECB</small>' : ''}</figcaption></figure>
      <figure>${my ? `<button class="zoom" aria-label="Moja slika čez cel zaslon"><img alt="Moja slika kovanca" src="${esc(my)}"></button>` : '<button data-do="gallery"><div class="none">Dodaj sliko</div></button>'}<figcaption>Moja slika${my ? '<span class="links"><button class="link" data-do="adjust">Uredi</button><button class="link" data-do="gallery">Zamenjaj</button></span>' : ''}</figcaption></figure>
    </div>
    <h1>${esc(c.t)}</h1><dl class="facts"><dt>Država</dt><dd>${COUNTRY[c.c]}</dd><dt>Leto</dt><dd>${c.y}</dd><dt>Izdan</dt><dd id="issued">…</dd><dt>Naklada</dt><dd id="made">${c.m == null ? 'ni znana' : `${c.m.toLocaleString('sl')} kosov`}${t ? `, ${t.toLowerCase()}` : ''}${rarer >= 50 ? `<small>Redkejši od ${rarer} % spominskih kovancev za 2 €.</small>` : ''}</dd>
      <dt>Vrednost</dt><dd><b>${worth(c)}</b><small>${c.m == null ? 'Naklada ni znana, zato ocene ni.' : `Ocena po nakladi za nerabljen kovanec.${wanted(c) ? ' Zbiralci ga zelo iščejo, zato je vreden več od drugih s podobno naklado.' : ''} Kovanec iz obtoka je običajno vreden manj, vedno pa vsaj 2 €.`}</small><div id="price">${prices(c)}</div></dd></dl>
    ${it ? `<div class="qty"><button data-delta="-1" data-id="${id}" aria-label="Odstrani kos">−</button><b>${it.qty} v zbirki</b><button data-delta="1" data-id="${id}" aria-label="Dodaj kos">+</button></div>`
      : `<button class="btn" data-delta="1" data-id="${id}">Dodaj v zbirko</button>`}
    ${last ? '<button class="btn alt" data-do="others">Ni pravi kovanec</button>' : ''}
    <button class="btn alt" data-do="back">${reply || tab === 'scan' ? 'Naslednji kovanec' : 'Nazaj'}</button><section id="about"></section>`;
  app.dataset.coin = open = id;
  if (it?.large && !largeOf(id)) loadLarge(id);
  about(c);
  scrollTo(0, 0);
}

function choose(title, text, ids) {
  open = null;
  app.innerHTML = `${photo ? `<img class="shot" alt="Tvoja slika" src="${photo}">` : ''}<h1>${esc(title)}</h1><p class="mute">${esc(text)}</p>
    ${ids.map(id => row(byId.get(id))).join('')}<button class="btn" data-do="again">Popravi odgovor</button><button class="btn alt" data-do="search">Poišči ročno</button>`;
  scrollTo(0, 0);
}

async function loadImage(src) { if (!src) return null; const i = new Image(); i.src = src; try { await i.decode(); return i; } catch { return null; } }
// Močno pomanjšanje po korakih na pol, sicer nekateri brskalniki izpuščajo pike.
function shrunk(c, to) {
  let w = c.width || c.naturalWidth;
  while (w > to * 2) { const o = document.createElement('canvas'); w = o.width = o.height = Math.ceil(w / 2); const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, w); c = o; }
  return c;
}
const BIG = 2000, MAX_CHARS = 4_400_000; // največja shranjena slika
// view: { deg, zoom, x, y } – zasuk, povečava in premik slike v krogu; x in y sta deleža premera.
const jpeg = (c, size, q, { deg = 0, zoom = 1, x = 0, y = 0 } = {}) => {
  const o = document.createElement('canvas'), w = c.width || c.naturalWidth, n = o.width = o.height = Math.round(Math.min(size, Math.max(240, w / zoom)));
  const p = o.getContext('2d'); p.imageSmoothingQuality = 'high';
  p.translate(n / 2 + x * n, n / 2 + y * n); p.rotate(deg * Math.PI / 180); p.scale(zoom, zoom); p.drawImage(shrunk(c, n * zoom), -n / 2, -n / 2, n, n);
  let url = o.toDataURL('image/jpeg', q);
  while (url.length > MAX_CHARS && q > .6) url = o.toDataURL('image/jpeg', q -= .05); // omejitev Netlifyja je 6 MB na zahtevek
  return url;
};
// Obrezovanje in vrtenje; s plain tudi izbira med izboljšano in izvirno. Vrne { image, view } ali null.
async function editPhoto({ better, plain, zoom = { better: 1 }, found = true }) {
  const official = await loadImage(open && byId.get(open).o && `/official/big/${open}.webp`), adding = !!plain;
  const d = $('#preview'), box = $('#crop'), img = $('#cropimg'), form = d.querySelector('form'), slider = $('#zoom');
  const source = { better, plain }, url = {}, start = v => ({ deg: 0, zoom: zoom[v], x: 0, y: 0 }), views = { better: start('better'), plain: start('plain') };
  let now = 'better', tries = null; // tries: možni zasuki glede na original
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const draw = () => {
    const v = views[now];
    v.x = clamp(v.x, -v.zoom / 2, v.zoom / 2); v.y = clamp(v.y, -v.zoom / 2, v.zoom / 2);
    img.style.transform = `translate(${v.x * 100}%,${v.y * 100}%) rotate(${v.deg}deg) scale(${v.zoom})`;
    $('#deg').textContent = `${v.deg}°`; slider.value = Math.log2(v.zoom); $('#percent').textContent = `${Math.round(v.zoom * 100)} %`;
  };
  const show = v => { now = v; tries = null; img.src = url[v] ||= jpeg(source[v], BIG, .92); draw(); };
  // Povečava in zasuk potekata okoli točke (px, py), privzeto okoli središča kroga.
  const scale = (to, px = 0, py = 0) => { const v = views[now], z = clamp(to, .7, 8), k = z / v.zoom; v.x = px + (v.x - px) * k; v.y = py + (v.y - py) * k; v.zoom = z; draw(); };
  const turn = by => {
    const v = views[now], a = by * Math.PI / 180;
    [v.x, v.y] = [v.x * Math.cos(a) - v.y * Math.sin(a), v.x * Math.sin(a) + v.y * Math.cos(a)];
    v.deg = ((v.deg + by + 540) % 360) - 180; draw(); // od -180 do 179
  };
  // Poravna z originalom; vsak nov pritisk ponudi naslednji možni položaj.
  const align = auto => {
    const v = views[now];
    if (!tries) {
      const c = document.createElement('canvas'); c.width = c.height = 320;
      const p = c.getContext('2d'); p.translate(160 + v.x * 320, 160 + v.y * 320); p.rotate(v.deg * Math.PI / 180); p.scale(v.zoom, v.zoom); p.drawImage(source[now], -160, -160, 320, 320);
      const f = turnBetween(c, official);
      if (auto && !f.sure) return;
      tries = { turns: f.turns, k: 0, from: v.deg };
    } else tries.k = (tries.k + 1) % tries.turns.length;
    turn(tries.from + tries.turns[tries.k] - v.deg);
  };
  const fingers = new Map(), at = e => { const r = box.getBoundingClientRect(); return [(e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5]; };
  const middle = l => [l.reduce((n, p) => n + p[0], 0) / l.length, l.reduce((n, p) => n + p[1], 0) / l.length];
  const spread = l => l.length < 2 ? 0 : Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]);
  box.onpointerdown = e => { tries = null; if (fingers.size < 2) { fingers.set(e.pointerId, at(e)); box.setPointerCapture(e.pointerId); } };
  box.onpointermove = e => {
    if (!fingers.has(e.pointerId)) return;
    const was = [...fingers.values()]; fingers.set(e.pointerId, at(e));
    const is = [...fingers.values()], a = middle(was), b = middle(is), v = views[now];
    v.x += b[0] - a[0]; v.y += b[1] - a[1];
    if (spread(was) > .02) scale(v.zoom * spread(is) / spread(was), ...b); else draw();
  };
  box.onpointerup = box.onpointercancel = e => fingers.delete(e.pointerId);
  box.onwheel = e => { e.preventDefault(); tries = null; scale(views[now].zoom * Math.exp(-e.deltaY / 600), ...at(e)); };
  // − in +: dotik spremeni povečavo za natanko 1 odstotek, držanje ponavlja.
  let timer, held = false;
  const nudge = by => { tries = null; scale((Math.round(views[now].zoom * 100) + by) / 100); };
  const stop = () => { clearTimeout(timer); clearInterval(timer); };
  for (const b of d.querySelectorAll('[data-zoom]')) {
    const by = +b.dataset.zoom;
    b.onpointerdown = e => { if (e.button) return; stop(); held = false; timer = setTimeout(() => { held = true; timer = setInterval(() => nudge(by), 50); }, 400); };
    b.onpointerup = b.onpointercancel = b.onpointerleave = stop;
    b.oncontextmenu = e => e.preventDefault(); // dolg dotik na Androidu
    b.onclick = () => { if (!held) nudge(by); held = false; };
  }
  slider.oninput = () => { tries = null; scale(2 ** slider.value); };
  form.onchange = e => { if (e.target.name === 'version') show(e.target.value); };
  d.onclick = e => { const by = e.target.closest('[data-turn]')?.dataset.turn; if (by) { tries = null; turn(+by); } if (e.target.closest('#align')) align(); };
  form.reset(); $('#versions').hidden = !plain; $('#nocoin').hidden = found; d.returnValue = '';
  $('#ref').hidden = $('#align').hidden = !official;
  if (official) $('#ref img').src = official.src;
  show('better');
  if (official && adding && found) { align(true); views.plain.deg = views.better.deg; tries = null; } // nova slika: samo ob jasnem ujemanju
  d.showModal();
  return new Promise(done => { d.onclose = () => { stop(); done(d.returnValue === 'save' ? { image: source[now], view: views[now] } : null); }; });
}

async function adjustPhoto() {
  const id = open;
  if (items[id]?.large && !largeOf(id)) await loadLarge(id);
  if (open !== id) return;
  // Brez velike slike ne urejamo, sicer bi jo prepisala mala.
  if (items[id]?.large && !largeOf(id)) return toast('Slike ni mogoče naložiti. Poskusi znova.');
  const img = await loadImage($('#app .pair figure:last-child img').src);
  if (!img) return toast('Slike ni mogoče odpreti. Poskusi znova.');
  const pick = await editPhoto({ better: img });
  if (pick && (pick.view.deg || pick.view.x || pick.view.y || pick.view.zoom !== 1)) await storePhoto(pick);
}

async function addPhoto(file) {
  toast('Izboljšujem sliko.');
  await new Promise(r => setTimeout(r, 50)); // da se obvestilo izriše pred računanjem
  let pick;
  try { pick = await editPhoto(await enhance(file)); }
  catch (e) { console.error(e); return toast('Slike ni mogoče odpreti. Poskusi znova.'); }
  if (!pick) return;
  await storePhoto(pick);
}

async function storePhoto({ image, view }) {
  loose = !open; // slika, dodana, preden je bil kovanec znan, še ni poravnana
  photo = jpeg(image, BIG, .93, view); thumb = jpeg(image, 240, .8, view);
  if (!open) return tab === 'scan' && render();
  const id = open;
  if (!items[id]) return coin(id); // slika se shrani, ko kovanec dodaš
  toast('Shranjujem sliko.');
  try {
    ({ items } = await api('collection', { id, delta: 0, photo: thumb, large: photo }));
    device.set('zbirka', items); photo = thumb = null; toast('Slika je shranjena.');
    if (open === id) coin(id);
  } catch (err) { photo = thumb = null; toast(err.offline ? 'Brez interneta slike ni mogoče shraniti.' : err.message); }
}

function recognise() {
  if (!reply.trim()) return toast('Najprej prilepi Claudov odgovor.');
  last = match(reply, catalog);
  if (last.confident) return coin(last.candidates[0]);
  if (last.status === 'regular') { // ni za zbirko: takoj pripravljeno za naslednjega
    reply = ''; photo = thumb = last = null; tab = 'scan'; render();
    $('#reply').insertAdjacentHTML('beforebegin', '<p class="notice" role="status"><b>To je navaden kovanec.</b> Vnesi naslednjega.</p>');
    if (hover.matches) $('#reply').focus();
    return;
  }
  const msg = {
    match: ['Kateri je pravi?', 'Odgovor ne določa enega samega kovanca. Izberi pravega.'],
    none: ['Ni zadetka', 'V odgovoru ni države, leta ali motiva iz kataloga.'],
    common_side: ['Obrni kovanec', 'To je skupna stran. Slikaj stran z motivom.'],
  }[last.status];
  choose(...msg, last.candidates);
}

async function copyPrompt() {
  try { await navigator.clipboard.writeText(PROMPT); toast('Navodilo je kopirano. Prilepi ga v nov pogovor s Claudom.'); }
  catch { const d = $('#prompt'); d.open = true; getSelection().selectAllChildren(d.querySelector('pre')); toast('Kopiraj označeno besedilo.'); }
}

document.addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.tab || b.dataset.do === 'search') { tab = b.dataset.tab || 'search'; filter = { q: '', c: '' }; if (b.dataset.tab) { photo = thumb = null; reply = ''; } last = null; return render(); }
  if (b.dataset.coin) { top = scrollY; return coin(b.dataset.coin); }
  if (b.dataset.do === 'logout') { device.set('kljuc', null); device.set('zbirka', null); items = {}; larges.clear(); photo = thumb = last = null; reply = ''; tab = 'mine'; return login(); }
  if (b.dataset.do === 'adjust') return adjustPhoto();
  if (b.dataset.do === 'copy') return copyPrompt();
  if (b.dataset.do === 'recognise') return recognise();
  if (b.dataset.do === 'again') { tab = 'scan'; last = null; return render(); }
  // Telefon: kamera ali galerija. Računalnik: takoj izbira datoteke.
  if (b.dataset.do === 'gallery') return matchMedia('(pointer:coarse)').matches ? $('#source').showModal() : $('#gallery').click();
  if (b.closest('#source')) {
    $('#source').close();
    if (b.dataset.do !== 'cancel') $(b.dataset.do === 'camera' ? '#camera' : '#gallery').click();
    return;
  }
  if (b.dataset.do === 'back') { if (reply) tab = 'scan'; const from = reply ? 0 : top; photo = thumb = last = null; reply = ''; render(); return scrollTo(0, from); }
  if (b.dataset.do === 'others') return choose('Kateri je pravi?', 'Izberi podobnega ali poišči ročno.', last.candidates.filter(id => id !== app.dataset.coin));
  if (b.dataset.delta) {
    b.disabled = true;
    const id = b.dataset.id, delta = +b.dataset.delta;
    if (delta > 0 && thumb && loose && !mine(byId.get(id)) && byId.get(id).o) {
      const [img, official] = await Promise.all([loadImage(photo), loadImage(`/official/big/${id}.webp`)]), f = img && official && turnBetween(img, official);
      if (f?.sure) { const view = { deg: f.turns[0] }; photo = jpeg(img, BIG, .93, view); thumb = jpeg(img, 240, .8, view); }
      loose = false;
    }
    try {
      ({ items } = await api('collection', { id, delta, ...(delta > 0 && thumb && !mine(byId.get(id)) && { photo: thumb, large: photo }) }));
      device.set('zbirka', items); if (delta > 0) photo = thumb = null; coin(id); toast(delta > 0 ? 'Dodano v zbirko.' : 'Odstranjeno iz zbirke.');
    } catch (err) { b.disabled = false; toast(err.offline ? 'Brez interneta zbirke ni mogoče spremeniti.' : err.message); }
  }
});
// Povečava: z miško ob prehodu čez sliko. Klik ali dotik odpre cel zaslon, kjer nov klik poveča (vleci za premik).
const hover = matchMedia('(hover:hover)');
function aim(z, e) {
  const r = z.getBoundingClientRect(), at = (v, a, n) => Math.max(0, Math.min(100, (v - a) / n * 100)) + '%';
  z.firstElementChild.style.transformOrigin = `${at(e.clientX, r.left, r.width)} ${at(e.clientY, r.top, r.height)}`;
}
document.addEventListener('pointermove', e => { const z = e.target.closest?.('.zoom'); if (z && (hover.matches || z.classList.contains('on'))) aim(z, e); });
const full = $('#full'), fullZoom = full.querySelector('.zoom');
document.addEventListener('click', e => {
  const z = e.target.closest('.zoom');
  if (z === fullZoom) { if (z.classList.toggle('on')) aim(z, e); return; }
  if (full.open) return full.close(); // ozadje ali ×
  if (!z) return;
  const img = z.firstElementChild, big = fullZoom.firstElementChild;
  big.src = img.src; big.alt = img.alt;
  full.showModal();
});
full.addEventListener('close', () => fullZoom.classList.remove('on'));
document.addEventListener('submit', async e => {
  if (e.target.id !== 'login') return; // okno za izbiro slike se zapre samo
  e.preventDefault();
  const k = new FormData(e.target).get('k').trim();
  if (k.length < 6) return toast('Ključ naj ima vsaj 6 znakov.');
  device.set('kljuc', k); device.set('zbirka', null); await start();
});
for (const id of ['#camera', '#gallery']) $(id).onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) addPhoto(f); };

async function start() {
  if (!device.get('kljuc')) return login();
  try {
    const d = await api('collection'); items = d.items;
    if (d.isNew) toast('S tem ključem še ni zbirke, zato je prazna.');
    device.set('zbirka', items); render(); }
  catch (e) {
    if (!e.offline) { if (!$('#login')) app.innerHTML = `<h1>Ni uspelo</h1><p>${esc(e.message)}</p>`; return; }
    const s = device.get('zbirka');
    if (s) { items = s; render(); toast('Brez interneta: prikazana je shranjena zbirka.'); } else login();
  }
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
start();
