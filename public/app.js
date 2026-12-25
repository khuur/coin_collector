import catalog from './catalog.js';

const RARE = 900_000, VERY_RARE = 150_000;
const COUNTRY = { AD: 'Andora', AT: 'Avstrija', BE: 'Belgija', CY: 'Ciper', DE: 'Nemčija', EE: 'Estonija', ES: 'Španija', FI: 'Finska', FR: 'Francija', GR: 'Grčija', HR: 'Hrvaška', IE: 'Irska', IT: 'Italija', LT: 'Litva', LU: 'Luksemburg', LV: 'Latvija', MC: 'Monako', MT: 'Malta', NL: 'Nizozemska', PT: 'Portugalska', SI: 'Slovenija', SK: 'Slovaška', SM: 'San Marino', VA: 'Vatikan' };
const PICS = new Set(['SI-2025-1','DE-2014-1','SI-2023-1','DE-2021-1','GR-2017-2','DE-2006-1','DE-2019-2','IT-2013-1','FR-2024-1','IT-2012-1','SI-2022-1','SI-2026-1','DE-2025-2','IT-2006-1','BE-2012-1','DE-2017-1','SI-2024-1']);
const byId = new Map(catalog.map(c => [c.id, c]));
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fold = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

let items = {}, tab = 'scan', photo = null, thumb = null, last = null, filter = { q: '', c: '' }, seq = 0;
const saved = { get() { try { return JSON.parse(localStorage.zbirka); } catch { return null; } }, set(v) { try { v ? localStorage.zbirka = JSON.stringify(v) : localStorage.removeItem('zbirka'); } catch { /* zasebno okno */ } } };

const mintage = m => m == null ? 'naklada ni znana' : m >= 1e6 ? `${(m / 1e6).toLocaleString('sl', { maximumFractionDigits: 1 })} mio kosov` : `${m.toLocaleString('sl')} kosov`;
const tier = c => c.m != null && c.m <= VERY_RARE ? 'Zelo redek' : c.m != null && c.m < RARE ? 'Redek' : '';
const pic = c => {
  const src = items[c.id]?.photo || (PICS.has(c.id) ? `/coins/${c.id}.jpg` : '');
  return src ? `<img class="pic" alt="" loading="lazy" src="${esc(src)}">` : `<div class="pic" aria-hidden="true">${c.c}</div>`;
};
const row = c => `<button class="row" data-coin="${c.id}">${pic(c)}<div><b>${esc(c.t)}</b><small>${COUNTRY[c.c]} ${c.y}, ${mintage(c.m)}</small></div>${items[c.id]?.qty > 1 ? `<span class="tag have">${items[c.id].qty}×</span>` : !items[c.id] && tier(c) ? `<span class="tag rare">${tier(c)}</span>` : ''}</button>`;

function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3500); }

async function api(path, body) {
  let r;
  try { r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}); }
  catch { throw Object.assign(new Error('Ni povezave z internetom.'), { offline: true }); }
  const d = await r.json().catch(() => ({ error: 'Strežnik ne odgovarja.' }));
  if (r.status === 401 && path !== 'login') { login(); throw new Error('Prijavi se znova.'); }
  if (!r.ok) throw new Error(d.error || 'Napaka.');
  return d;
}

function login() {
  $('#nav').hidden = true;
  app.innerHTML = `<h1>Kovanci</h1><p class="mute">Vnesi geslo. Na tej napravi ostaneš prijavljen.</p>
    <form id="login"><label>Geslo<input type="password" name="p" autocomplete="current-password" required></label><button class="btn">Prijava</button></form>`;
}

function render() {
  $('#nav').hidden = false;
  document.querySelectorAll('#nav button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (tab === 'scan') {
    app.innerHTML = `<h1>Ali ga že imam?</h1><p class="mute">Slikaj stran z motivom, od blizu.</p>
      <button class="shoot" data-do="camera">Slikaj<small>kovanec za 2 €</small></button>
      <button class="btn alt" data-do="gallery">Izberi sliko iz galerije</button><button class="btn alt" data-do="search">Poišči ročno</button>`;
    return;
  }
  const list = catalog.filter(c => tab === 'search' || (tab === 'mine') === !!items[c.id]);
  const n = Object.keys(items).length;
  const head = { mine: ['Moja zbirka', `${n} različnih od ${catalog.length}`], missing: ['Manjkajo mi', `${catalog.length - n} kovancev, najredkejši na vrhu`], search: ['Poišči kovanec', 'Vpiši državo, leto ali motiv.'] }[tab];
  app.innerHTML = `<h1>${head[0]}</h1><p class="mute">${head[1]}</p><div class="filters"><input id="q" type="search" aria-label="Iskanje" placeholder="Išči" value="${esc(filter.q)}">
    <select id="c" aria-label="Država"><option value="">Vse</option>${Object.entries(COUNTRY).sort((a, b) => a[1].localeCompare(b[1], 'sl')).map(([k, v]) => `<option value="${k}" ${k === filter.c ? 'selected' : ''}>${v}</option>`).join('')}</select></div><div id="list"></div>`;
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
  const c = byId.get(id), it = items[id], t = tier(c);
  const [cls, title, text] = it ? ['have', 'Že imaš', it.qty > 1 ? `Doma imaš ${it.qty} kose.` : 'Doma imaš en kos.']
    : t ? ['rare', `Nimaš, ${t.toLowerCase()}`, 'Potrudi se zanj.'] : ['take', 'Nimaš, vzemi', 'Zamenjaj ga za svoja 2 €.'];
  app.innerHTML = `<div class="verdict ${cls}" role="status"><h1>${title}</h1><p>${text}</p></div>
    ${photo ? `<img class="shot" alt="Tvoja slika" src="${photo}">` : ''}
    <h1>${esc(c.t)}</h1><p>${COUNTRY[c.c]} ${c.y}</p><p class="mute">Naklada: ${mintage(c.m)}</p>
    <p><a href="https://www.ecb.europa.eu/euro/coins/comm/html/comm_${c.y}.en.html" target="_blank" rel="noopener noreferrer">Primerjaj s sliko pri ECB</a></p>
    ${it ? `<div class="qty"><button data-delta="-1" data-id="${id}" aria-label="Odstrani kos">−</button><b>${it.qty} v zbirki</b><button data-delta="1" data-id="${id}" aria-label="Dodaj kos">+</button></div>`
      : `<button class="btn" data-delta="1" data-id="${id}">Dodaj v zbirko</button>`}
    ${last ? '<button class="btn alt" data-do="others">Ni pravi kovanec</button>' : ''}
    <button class="btn alt" data-do="back">${photo ? 'Slikaj naslednjega' : 'Nazaj'}</button>`;
  app.dataset.coin = id;
  scrollTo(0, 0);
}

function choose(title, text, ids) {
  app.innerHTML = `${photo ? `<img class="shot" alt="Tvoja slika" src="${photo}">` : ''}<h1>${esc(title)}</h1><p class="mute">${esc(text)}</p>
    ${ids.map(id => row(byId.get(id))).join('')}<button class="btn" data-do="camera">Slikaj znova</button><button class="btn alt" data-do="search">Poišči ročno</button>`;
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

async function scan(file) {
  const my = ++seq;
  tab = 'scan'; last = null; render();
  try { photo = await shrink(file, 1400); thumb = await shrink(file, 200, true); }
  catch { photo = null; return toast('Slike ni mogoče odpreti. Poskusi znova.'); }
  if (my !== seq) return;
  app.innerHTML = `<img class="shot" alt="Tvoja slika" src="${photo}"><div class="spin"></div><p class="center" role="status">Prepoznavam kovanec</p>`;
  try {
    const r = await api('recognise', { image: photo.split(',')[1] });
    if (my !== seq) return;
    last = r;
    if (r.status === 'match' && r.confident) return coin(r.candidates[0]);
    const msg = {
      match: ['Kateri je pravi?', `Nisem prepričan. Vidim: ${r.seen}`],
      not_in_catalog: ['Tega ni v katalogu', `Vidim: ${r.seen}`],
      regular: ['Navaden kovanec', 'Ni spominski kovanec za 2 €, zato ga ne zbiraš.'],
      common_side: ['Obrni kovanec', 'To je skupna stran. Slikaj stran z motivom.'],
      unreadable: ['Slika ni dovolj jasna', 'Slikaj od bližje, brez odseva.'],
      not_coin: ['Ne vidim kovanca', 'Kovanec naj bo na sredini slike.'],
    }[r.status];
    choose(...msg, r.status === 'match' ? r.candidates : []);
  } catch (e) {
    if (my !== seq || !$('.spin')) return;
    choose(e.offline ? 'Ni povezave' : 'Ni uspelo', e.offline ? 'Brez interneta lahko kovanec poiščeš ročno.' : e.message, []);
  }
}

document.addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.tab || b.dataset.do === 'search') { seq++; tab = b.dataset.tab || 'search'; filter = { q: '', c: '' }; if (b.dataset.tab) photo = thumb = null; last = null; return render(); }
  if (b.dataset.coin) return coin(b.dataset.coin);
  if (b.dataset.do === 'camera') return $('#camera').click();
  if (b.dataset.do === 'gallery') return $('#gallery').click();
  if (b.dataset.do === 'back') { if (photo) tab = 'scan'; photo = thumb = last = null; return render(); }
  if (b.dataset.do === 'others') return choose('Kateri je pravi?', 'Izberi podobnega ali poišči ročno.', last.candidates.filter(id => id !== app.dataset.coin));
  if (b.dataset.delta) {
    b.disabled = true;
    const id = b.dataset.id, delta = +b.dataset.delta;
    try {
      ({ items } = await api('collection', { id, delta, photo: delta > 0 ? thumb : undefined }));
      saved.set(items); coin(id); toast(delta > 0 ? 'Dodano v zbirko.' : 'Odstranjeno iz zbirke.');
    } catch (err) { b.disabled = false; toast(err.offline ? 'Brez interneta zbirke ni mogoče spremeniti.' : err.message); }
  }
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  try { await api('login', { password: new FormData(e.target).get('p') }); await start(); } catch (err) { toast(err.message); }
});
for (const id of ['#camera', '#gallery']) $(id).onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) scan(f); };

async function start() {
  try { ({ items } = await api('collection')); saved.set(items); render(); }
  catch (e) {
    if (!e.offline) { if (!$('#login')) app.innerHTML = `<h1>Ni uspelo</h1><p>${esc(e.message)}</p>`; return; }
    const s = saved.get();
    if (s) { items = s; render(); toast('Brez interneta: prikazana je shranjena zbirka.'); } else login();
  }
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
start();
