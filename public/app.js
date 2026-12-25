import catalog from './catalog.js';
import { PROMPT, fold, match } from './match.js';

const RARE = 900_000, VERY_RARE = 150_000;
const COUNTRY = { AD: 'Andora', AT: 'Avstrija', BE: 'Belgija', CY: 'Ciper', DE: 'Nemčija', EE: 'Estonija', ES: 'Španija', FI: 'Finska', FR: 'Francija', GR: 'Grčija', HR: 'Hrvaška', IE: 'Irska', IT: 'Italija', LT: 'Litva', LU: 'Luksemburg', LV: 'Latvija', MC: 'Monako', MT: 'Malta', NL: 'Nizozemska', PT: 'Portugalska', SI: 'Slovenija', SK: 'Slovaška', SM: 'San Marino', VA: 'Vatikan' };
const PICS = new Set(['SI-2025-1','DE-2014-1','SI-2023-1','DE-2021-1','GR-2017-2','DE-2006-1','DE-2019-2','IT-2013-1','FR-2024-1','IT-2012-1','SI-2022-1','SI-2026-1','DE-2025-2','IT-2006-1','BE-2012-1','DE-2017-1','SI-2024-1']);
const byId = new Map(catalog.map(c => [c.id, c]));
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

let items = {}, tab = 'scan', photo = null, thumb = null, last = null, filter = { q: '', c: '' }, reply = '', open = null; // open: kovanec, ki je na zaslonu
const device = { // kar si zapomni ta naprava: ključ in kopija zbirke
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch { /* zasebno okno */ } },
};

const mintage = m => m == null ? 'naklada ni znana' : m >= 1e6 ? `${(m / 1e6).toLocaleString('sl', { maximumFractionDigits: 1 })} mio kosov` : `${m.toLocaleString('sl')} kosov`;
const tier = c => c.m != null && c.m <= VERY_RARE ? 'Zelo redek' : c.m != null && c.m < RARE ? 'Redek' : '';
const mine = c => items[c.id]?.photo || (items[c.id] && PICS.has(c.id) ? `/coins/${c.id}.jpg` : '');
const pic = c => {
  const src = mine(c) || (c.o ? `/official/${c.id}.webp` : '');
  return src ? `<img class="pic" alt="" loading="lazy" src="${esc(src)}">` : `<div class="pic" aria-hidden="true">${c.c}</div>`;
};
const row = c => `<button class="row" data-coin="${c.id}">${pic(c)}<div><b>${esc(c.t)}</b><small>${COUNTRY[c.c]} ${c.y}, ${mintage(c.m)}</small></div>${items[c.id]?.qty > 1 ? `<span class="tag have">${items[c.id].qty}×</span>` : !items[c.id] && tier(c) ? `<span class="tag rare">${tier(c)}</span>` : ''}</button>`;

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

function render() {
  open = null;
  $('#nav').hidden = false;
  document.querySelectorAll('#nav button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (tab === 'scan') {
    app.innerHTML = `<h1>Ali ga že imam?</h1><p class="mute">Pošlji sliko v svoj pogovor s Claudom in odgovor prilepi sem.</p>
      <textarea id="reply" rows="6" aria-label="Claudov odgovor" placeholder="DRŽAVA: SI&#10;LETO: 2025&#10;MOTIV: …">${esc(reply)}</textarea>
      <button class="btn" data-do="recognise">Poišči kovanec</button><a class="btn alt" href="https://claude.ai/recents" target="_blank" rel="noopener noreferrer">Odpri Claude</a>
      ${photo ? `<img class="shot" alt="Tvoja slika" src="${photo}">` : ''}
      <button class="btn alt" data-do="gallery">${photo ? 'Zamenjaj sliko' : 'Dodaj sliko za zbirko (neobvezno)'}</button><button class="btn alt" data-do="search">Poišči ročno</button>
      <details id="prompt"><summary>Prva nastavitev pogovora s Claudom</summary><p>Začni nov pogovor, pošlji to navodilo in pogovor označi z zvezdico. Potem vanj pošiljaš samo še slike.</p>
        <button class="btn alt" data-do="copy">Kopiraj navodilo</button><pre>${esc(PROMPT)}</pre></details>`;
    $('#reply').oninput = e => { reply = e.target.value; if (e.inputType === 'insertFromPaste' && reply.trim()) recognise(); };
    return;
  }
  const list = catalog.filter(c => tab === 'search' || (tab === 'mine') === !!items[c.id]);
  const n = Object.keys(items).length;
  const head = { mine: ['Moja zbirka', `${n} različnih od ${catalog.length}`], missing: ['Manjkajo mi', `${catalog.length - n} kovancev, najredkejši na vrhu`], search: ['Poišči kovanec', 'Vpiši državo, leto ali motiv.'] }[tab];
  app.innerHTML = `<h1>${head[0]}</h1><p class="mute">${head[1]}</p><div class="filters"><input id="q" type="search" aria-label="Iskanje" placeholder="Išči" value="${esc(filter.q)}">
    <select id="c" aria-label="Država"><option value="">Vse</option>${Object.entries(COUNTRY).sort((a, b) => a[1].localeCompare(b[1], 'sl')).map(([k, v]) => `<option value="${k}" ${k === filter.c ? 'selected' : ''}>${v}</option>`).join('')}</select></div><div id="list"></div>
    ${tab === 'mine' ? `${n ? '' : '<button class="btn" data-do="seed">Dodaj začetnih 17 kovancev</button>'}<button class="btn alt" data-do="logout">Zamenjaj ključ</button>` : ''}`;
  const draw = () => {
    const words = fold(filter.q).split(/\s+/).filter(Boolean);
    let r = list.filter(c => (!filter.c || c.c === filter.c) && words.every(w => fold(`${COUNTRY[c.c]} ${c.y} ${c.t}`).includes(w)));
    r = tab === 'missing' ? r.sort((a, b) => (a.m ?? 1e12) - (b.m ?? 1e12)) : r.sort((a, b) => b.y - a.y || a.c.localeCompare(b.c));
    $('#list').innerHTML = r.slice(0, 150).map(row).join('') + (r.length > 150 ? `<p class="mute">Še ${r.length - 150}. Zoži iskanje.</p>` : r.length ? '' : '<p class="mute">Ni zadetkov.</p>');
  };
  $('#q').oninput = e => { filter.q = e.target.value; draw(); };
  $('#c').onchange = e => { filter.c = e.target.value; draw(); };
  draw();
}

function coin(id) {
  const c = byId.get(id), it = items[id], t = tier(c), my = it ? mine(c) || thumb : thumb;
  const [cls, title, text] = it ? ['have', 'Že imaš', it.qty > 1 ? `Doma imaš ${it.qty} kose.` : 'Doma imaš en kos.']
    : t ? ['rare', `Nimaš, ${t.toLowerCase()}`, 'Potrudi se zanj.'] : ['take', 'Nimaš, vzemi', 'Zamenjaj ga za svoja 2 €.'];
  app.innerHTML = `<div class="verdict ${cls}" role="status"><h1>${title}</h1><p>${text}</p></div>
    <div class="pair">
      <figure>${c.o ? `<span class="zoom"><img alt="Uradna slika kovanca" src="/official/big/${id}.webp"></span>` : '<div class="none">Uradne slike še ni</div>'}<figcaption>Original${c.o ? '<small>Vir: ECB</small>' : ''}</figcaption></figure>
      <figure><button data-do="gallery" aria-label="${my ? 'Zamenjaj mojo sliko' : 'Dodaj mojo sliko'}">${my ? `<span class="zoom"><img alt="Moja slika kovanca" src="${esc(my)}"></span>` : '<div class="none">Dodaj sliko</div>'}</button><figcaption>Moja slika${my ? '<small>Tapni za zamenjavo</small>' : ''}</figcaption></figure>
    </div>
    <h1>${esc(c.t)}</h1><p>${COUNTRY[c.c]} ${c.y}</p><p class="mute">Naklada: ${mintage(c.m)}</p>
    <p><a href="https://www.ecb.europa.eu/euro/coins/comm/html/comm_${c.y}.en.html" target="_blank" rel="noopener noreferrer">Primerjaj s sliko pri ECB</a></p>
    ${it ? `<div class="qty"><button data-delta="-1" data-id="${id}" aria-label="Odstrani kos">−</button><b>${it.qty} v zbirki</b><button data-delta="1" data-id="${id}" aria-label="Dodaj kos">+</button></div>`
      : `<button class="btn" data-delta="1" data-id="${id}">Dodaj v zbirko</button>`}
    ${last ? '<button class="btn alt" data-do="others">Ni pravi kovanec</button>' : ''}
    <button class="btn alt" data-do="back">${reply || tab === 'scan' ? 'Naslednji kovanec' : 'Nazaj'}</button>`;
  app.dataset.coin = open = id;
  scrollTo(0, 0);
}

function choose(title, text, ids) {
  open = null;
  app.innerHTML = `${photo ? `<img class="shot" alt="Tvoja slika" src="${photo}">` : ''}<h1>${esc(title)}</h1><p class="mute">${esc(text)}</p>
    ${ids.map(id => row(byId.get(id))).join('')}<button class="btn" data-do="again">Popravi odgovor</button><button class="btn alt" data-do="search">Poišči ročno</button>`;
  scrollTo(0, 0);
}

async function shrink(file, max, square) {
  const b = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const side = Math.min(b.width, b.height), k = Math.min(1, max / (square ? side : Math.max(b.width, b.height)));
  const w = square ? side : b.width, h = square ? side : b.height, cv = document.createElement('canvas');
  cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  cv.getContext('2d').drawImage(b, (b.width - w) / 2, (b.height - h) / 2, w, h, 0, 0, cv.width, cv.height);
  b.close();
  return cv.toDataURL('image/jpeg', square ? .7 : .88);
}

async function addPhoto(file) {
  try { const p = await shrink(file, 600), t = await shrink(file, 240, true); photo = p; thumb = t; }
  catch { return toast('Slike ni mogoče odpreti. Poskusi znova.'); }
  if (!open) return tab === 'scan' && render();
  const id = open;
  if (!items[id]) return coin(id); // slika se shrani, ko kovanec dodaš
  try {
    ({ items } = await api('collection', { id, delta: 0, photo: thumb }));
    device.set('zbirka', items); photo = thumb = null; toast('Slika je shranjena.');
    if (open === id) coin(id);
  } catch (err) { photo = thumb = null; toast(err.offline ? 'Brez interneta slike ni mogoče shraniti.' : err.message); }
}

function recognise() {
  if (!reply.trim()) return toast('Najprej prilepi Claudov odgovor.');
  last = match(reply, catalog);
  if (last.confident) return coin(last.candidates[0]);
  const msg = {
    match: ['Kateri je pravi?', 'Odgovor ne določa enega samega kovanca. Izberi pravega.'],
    none: ['Ni zadetka', 'V odgovoru ni države, leta ali motiva iz kataloga.'],
    regular: ['Navaden kovanec', 'Ni spominski kovanec za 2 €, zato ga ne zbiraš.'],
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
  if (b.dataset.coin) return coin(b.dataset.coin);
  if (b.dataset.do === 'logout') { device.set('kljuc', null); device.set('zbirka', null); items = {}; photo = thumb = last = null; reply = ''; tab = 'scan'; return login(); }
  if (b.dataset.do === 'seed') {
    b.disabled = true;
    try { ({ items } = await api('collection', { seed: true })); device.set('zbirka', items); return render(); }
    catch (err) { b.disabled = false; return toast(err.message); }
  }
  if (b.dataset.do === 'copy') return copyPrompt();
  if (b.dataset.do === 'recognise') return recognise();
  if (b.dataset.do === 'again') { tab = 'scan'; last = null; return render(); }
  if (b.dataset.do === 'gallery') return $('#gallery').click();
  if (b.dataset.do === 'back') { if (reply) tab = 'scan'; photo = thumb = last = null; reply = ''; return render(); }
  if (b.dataset.do === 'others') return choose('Kateri je pravi?', 'Izberi podobnega ali poišči ročno.', last.candidates.filter(id => id !== app.dataset.coin));
  if (b.dataset.delta) {
    b.disabled = true;
    const id = b.dataset.id, delta = +b.dataset.delta;
    try {
      ({ items } = await api('collection', { id, delta, photo: delta > 0 ? thumb : undefined }));
      device.set('zbirka', items); if (delta > 0) photo = thumb = null; coin(id); toast(delta > 0 ? 'Dodano v zbirko.' : 'Odstranjeno iz zbirke.');
    } catch (err) { b.disabled = false; toast(err.offline ? 'Brez interneta zbirke ni mogoče spremeniti.' : err.message); }
  }
});
// Povečava sledi kazalcu miške, velikost določa style.css.
document.addEventListener('mousemove', e => {
  const z = e.target.closest?.('.zoom');
  if (!z) return;
  const r = z.getBoundingClientRect();
  z.firstElementChild.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`;
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  const k = new FormData(e.target).get('k').trim();
  if (k.length < 6) return toast('Ključ naj ima vsaj 6 znakov.');
  device.set('kljuc', k); device.set('zbirka', null); await start();
});
$('#gallery').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) addPhoto(f); };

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
