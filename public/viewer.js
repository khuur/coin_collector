// Slika čez cel zaslon: povečava z dvema prstoma, kolescem ali dotikom, premik s potegom, poteg vstran zamenja sliko.
const $ = s => document.querySelector(s), box = $('#full'), img = $('#full img'), tabs = $('#full .versions'), TAP = 2.5, MAX = 6;
let list = [], at = 0, k = 1, x = 0, y = 0, moved = 0, wasZoomed = false;
const fingers = new Map(), clamp = (v, m) => Math.max(-m, Math.min(m, v));
const mid = l => [l.reduce((n, p) => n + p[0], 0) / l.length, l.reduce((n, p) => n + p[1], 0) / l.length];
const spread = l => Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]);
const draw = () => { const m = img.offsetWidth * (k - 1) / 2; x = clamp(x, m); y = clamp(y, m); img.style.transform = `translate(${x}px,${y}px) scale(${k})`; box.classList.toggle('on', k > 1); };
const point = e => [e.clientX - innerWidth / 2, e.clientY - box.clientHeight / 2]; // glede na sredino zaslona
const zoom = (to, [px, py]) => { to = Math.max(1, Math.min(MAX, to)); x = px + (x - px) * to / k; y = py + (y - py) * to / k; k = to; draw(); };
const smooth = on => img.classList.toggle('smooth', on);

function pick(i) {
  at = (i + list.length) % list.length; k = 1; x = y = 0;
  img.src = list[at].src; img.alt = list[at].alt; draw();
  tabs.querySelectorAll('input').forEach((r, j) => { r.checked = j === at; });
}
export function view(pictures, i) {
  list = pictures;
  tabs.hidden = list.length < 2;
  box.showModal();
  pick(i);
}
tabs.onchange = e => pick(+e.target.value);
box.addEventListener('close', () => { fingers.clear(); k = 1; x = y = 0; draw(); });
box.onpointerdown = e => {
  if (e.target.closest('button,.versions') || fingers.size > 1) return;
  if (!fingers.size) { moved = 0; wasZoomed = k > 1; }
  smooth(false); fingers.set(e.pointerId, point(e)); box.setPointerCapture(e.pointerId);
};
box.onpointermove = e => {
  if (!fingers.has(e.pointerId)) { // miška brez pritiska: povečana slika ji sledi
    if (e.pointerType === 'mouse' && k > 1) { const [px, py] = point(e), r = img.offsetWidth / 2; x = -clamp(px / r, 1) * r * (k - 1); y = -clamp(py / r, 1) * r * (k - 1); draw(); }
    return;
  }
  const was = [...fingers.values()]; fingers.set(e.pointerId, point(e));
  const is = [...fingers.values()], a = mid(was), b = mid(is);
  moved += Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (is.length === 2) { moved += 9; x += b[0] - a[0]; y += b[1] - a[1]; zoom(k * spread(is) / (spread(was) || 1), b); }
  else if (k > 1) { x += b[0] - a[0]; y += b[1] - a[1]; draw(); }
  else if (list.length > 1) { x += b[0] - a[0]; img.style.transform = `translate(${x}px)`; }
};
box.onpointerup = box.onpointercancel = e => {
  if (!fingers.delete(e.pointerId) || fingers.size) return;
  smooth(true);
  const p = point(e);
  if (e.type === 'pointerup' && moved < 8) {
    if (k === 1 && Math.hypot(...p) > img.offsetWidth / 2) return box.close(); // dotik ob kovancu
    return k > 1 ? zoom(1, [0, 0]) : zoom(TAP, p);
  }
  if (!wasZoomed && k === 1 && Math.abs(x) > 60) pick(at + 1); else draw();
};
box.addEventListener('touchmove', e => e.cancelable && e.preventDefault(), { passive: false }); // sicer brskalnik po hitrem potegu požre naslednji dotik
box.onwheel = e => { e.preventDefault(); smooth(false); zoom(k * Math.exp(-e.deltaY / 400), point(e)); };
box.querySelector('.close').onclick = () => box.close();
