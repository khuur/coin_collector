// Priprava moje slike: pomanjšanje, obrezovanje, povečava in vrtenje.
import { turnBetween } from './enhance.js';

const $ = s => document.querySelector(s);

export async function loadImage(src) { if (!src) return null; const i = new Image(); i.src = src; try { await i.decode(); return i; } catch { return null; } }
// Močno pomanjšanje po korakih na pol, sicer nekateri brskalniki izpuščajo pike.
function shrunk(c, to) {
  let w = c.width || c.naturalWidth;
  while (w > to * 2) { const o = document.createElement('canvas'); w = o.width = o.height = Math.ceil(w / 2); const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, w); c = o; }
  return c;
}
export const BIG = 2000, MAX_CHARS = 4_400_000; // največja shranjena slika
// view: { deg, zoom, x, y } – zasuk, povečava in premik slike v krogu; x in y sta deleža premera.
export const jpeg = (c, size, q, { deg = 0, zoom = 1, x = 0, y = 0 } = {}) => {
  const o = document.createElement('canvas'), w = c.width || c.naturalWidth, n = o.width = o.height = Math.round(Math.min(size, Math.max(240, w / zoom)));
  const p = o.getContext('2d'); p.imageSmoothingQuality = 'high';
  p.translate(n / 2 + x * n, n / 2 + y * n); p.rotate(deg * Math.PI / 180); p.scale(zoom, zoom); p.drawImage(shrunk(c, n * zoom), -n / 2, -n / 2, n, n);
  let url = o.toDataURL('image/jpeg', q);
  while (url.length > MAX_CHARS && q > .6) url = o.toDataURL('image/jpeg', q -= .05); // omejitev Netlifyja je 6 MB na zahtevek
  return url;
};
// Obrezovanje in vrtenje; s plain tudi izbira med izboljšano in izvirno. Vrne { image, view } ali null.
export async function editPhoto({ better, plain, zoom = { better: 1 }, found = true, official }) {
  const adding = !!plain; // official: uradna slika za primerjavo ali null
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
