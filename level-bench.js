{
const {W, H, TPS, world, solve} = Level, $ = id => document.getElementById(id), B = Level.U;
const cv = $('strip'), box = $('stripbox'), out = $('verdict'), cx = cv.getContext('2d'), bg = document.createElement('canvas');
// Rows from top to bottom: # block, ^ spike, . empty.
const PRESETS = {
  'Spike gaps': ['', '', '', '', '', '........^.....^^.....^..^......^^^'],
  'Rooftops': ['', '', '...................####', '.............####..####..###', '......####...####..####..###....', '......####^^^####^^####^^###...^..'],
  'Steps': ['', '', '', '....................###', '.................#..###', '........^......#.#..###.......^^'],
  'Can’t be done': ['', '', '', '', '', '..........^..........^^^^........']
};
const grid = rows => { const g = Array(W * H).fill(''); rows.forEach((r, i) => [...r].forEach((c, x) => { g[(H - 1 - i) * W + x] = c === '#' ? 'b' : c === '^' ? 's' : ''; })); return g; };
let g = grid(PRESETS['Rooftops']), w = world(g), res = null, look = LOOKS['Plain layout'], boxes = false, tool = 'b', U = 24, run = null, job = 0;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, D = devicePixelRatio || 1;
const X = x => x / B * U, pad = () => U * .7, Y = y => U * (H + .7) - y / B * U;      // level units to pixels

function size() {
  U = Math.max(22, box.clientWidth / (W + .7)); const pw = U * (W + .7), ph = U * (H + 1.8);
  for (const c of [cv, bg]) { c.width = Math.round(pw * D); c.height = Math.round(ph * D); }
  cv.style.width = pw + 'px'; cv.style.height = ph + 'px'; scene();
}
// Everything that stands still: decoration, blocks, spikes, hitboxes, the route.
function scene() {
  const c = bg.getContext('2d'), pw = U * (W + .7), ph = U * (H + 1.8), at = (x, y) => x < 0 || x >= W || y < 0 || y >= H ? '' : g[y * W + x];
  c.setTransform(D, 0, 0, D, 0, 0);
  const sky = c.createLinearGradient(0, 0, 0, Y(0)); sky.addColorStop(0, look.sky[0]); sky.addColorStop(1, look.sky[1]); c.fillStyle = sky; c.fillRect(0, 0, pw, ph);
  c.save(); c.beginPath(); c.rect(0, 0, pw, Y(0)); c.clip(); look.back(c, pw, Y(0), U); c.restore();
  c.fillStyle = look.ground; c.fillRect(0, Y(0), pw, ph); c.fillStyle = look.line; c.fillRect(0, Y(0), pw, 2);
  c.translate(pad(), 0);
  g.forEach((t, i) => { if (!t) return; const x = i % W, y = (i / W) | 0; look[t === 'b' ? 'block' : 'spike'](c, x * U, Y((y + 1) * B), U, {t:at(x, y + 1) !== 'b', b:at(x, y - 1) !== 'b' && y > 0, l:at(x - 1, y) !== 'b', r:at(x + 1, y) !== 'b'}); });
  if (res && res.ok) {
    c.strokeStyle = look.route; c.lineWidth = 2.5; c.lineJoin = 'round'; c.beginPath(); res.path.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](X(p.x), Y(p.y))); c.stroke();
  } else if (res) { const x = Math.min(W - 1, res.far + .5) * U; c.fillStyle = 'rgba(255,60,60,.3)'; c.fillRect(x, 0, pw - x, Y(0)); c.fillStyle = '#ff3c3c'; c.fillRect(x, 0, 3, Y(0)); }
  if (boxes) for (const b of w.items) { const hz = b.kind === 'hazard'; if (!hz && b.kind !== 'solid') continue; c.fillStyle = hz ? 'rgba(255,30,30,.55)' : 'rgba(30,110,255,.4)'; c.strokeStyle = hz ? '#ff1e1e' : '#1e6eff'; c.lineWidth = 1.5; c.fillRect(X(b.x0), Y(b.y1), X(b.x1 - b.x0), X(b.y1 - b.y0)); c.strokeRect(X(b.x0), Y(b.y1), X(b.x1 - b.x0), X(b.y1 - b.y0)); }
  if (res && res.ok) {
    c.font = '600 13px Figtree, sans-serif'; c.textAlign = 'center';
    for (const j of res.jumps) {
      const t = j.ms > 990 ? 'any time' : j.ms + ' ms', tw = c.measureText(t).width + 10, px = Math.max(tw / 2 + 2 - pad(), X(j.x)), py = Y(j.y - 15) + 5;
      c.fillStyle = look.route; c.beginPath(); c.arc(X(j.x), Y(j.y), 5.5, 0, 7); c.fill();
      c.fillStyle = '#1a1026'; c.fillRect(px - tw / 2, py, tw, 18); c.fillStyle = '#fff'; c.fillText(t, px, py + 13.5);
    }
  }
  draw();
}
function cube(s) {
  cx.save(); cx.translate(X(s.x), Y(s.y)); cx.save(); cx.rotate((s.rot || 0) * Math.PI / 180);
  cx.fillStyle = '#2a1b3d'; cx.fillRect(-U / 2, -U / 2, U, U); cx.fillStyle = '#ffc62e'; cx.fillRect(-U * .43, -U * .43, U * .86, U * .86);
  cx.fillStyle = '#2a1b3d'; cx.fillRect(-U * .25, -U * .2, U * .15, U * .2); cx.fillRect(U * .1, -U * .2, U * .15, U * .2); cx.fillRect(-U * .25, U * .12, U * .5, U * .11); cx.restore();
  if (boxes) { const k = GD.PHYS.INNER / B * U; cx.lineWidth = 2; cx.strokeStyle = '#19e05a'; cx.strokeRect(-U / 2, -U / 2, U, U); cx.strokeStyle = '#1e6eff'; cx.strokeRect(-k, -k, 2 * k, 2 * k); }
  cx.restore();
}
function draw() {
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(bg, 0, 0); cx.setTransform(D, 0, 0, D, pad() * D, 0);
  cube(run ? run.s : {x:0, y:15});
}
// The search runs in short slices, so drawing stays smooth.
function judge() {
  cancelAnimationFrame(job); w = world(g); res = null; $('watch').disabled = true; scene();
  const it = solve(w), t0 = performance.now();
  const slice = () => {
    const t = performance.now(); let r;
    do r = it.next(); while (!r.done && performance.now() - t < 10);
    if (!r.done) { if (t - t0 > 250) out.textContent = 'Looking for a way through…'; job = requestAnimationFrame(slice); return; }
    res = r.value; const n = res.ok ? res.jumps.length : 0, m = n ? Math.min(...res.jumps.map(j => j.ms)) : 0;
    out.textContent = !res.ok ? 'Nobody can beat this. Every route ends at the red line. Remove something and look again.'
      : n ? `It can be beaten, in ${n} ${n === 1 ? 'jump' : 'jumps'}. The tightest one gives you ${m > 990 ? 'all the time you want' : m + ' ms'}.` : 'It can be beaten without a single jump. Add something to jump over.';
    $('watch').disabled = !res.ok; scene();
  };
  slice();
}
function stop(msg) { if (run) cancelAnimationFrame(run.raf); run = null; $('watch').textContent = 'Watch the route'; if (msg) out.textContent = msg; draw(); }
// Shows the route the solver found. Nobody steers it.
function watch() {
  if (run) return stop();
  run = {s:res.path[0], n:0, acc:0, t:0, raf:0}; $('watch').textContent = 'Stop';
  const tick = t => {
    if (!run) return;
    run.acc += run.t ? Math.min(.1, (t - run.t) / 1000) : 0; run.t = t;
    while (run.acc >= 1 / TPS) { run.acc -= 1 / TPS; if (++run.n >= res.path.length) return stop('That’s the route the solver found.'); run.s = res.path[run.n]; }
    if (box.scrollWidth > box.clientWidth) box.scrollLeft = X(run.s.x) - box.clientWidth * .3;
    draw(); run.raf = requestAnimationFrame(tick);
  };
  run.raf = requestAnimationFrame(tick);
}
const cell = e => { const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left - pad()) / U), y = Math.floor((Y(0) - (e.clientY - r.top)) / U); return x > 1 && x < W && y >= 0 && y < H ? y * W + x : -1; };
let paint = null, down = null;
const put = i => { if (i >= 0 && g[i] !== paint) { g[i] = paint; judge(); } };
cv.addEventListener('pointerdown', e => {
  if (run) return;
  const i = cell(e); down = {i, x:e.clientX, y:e.clientY};
  paint = tool === 'x' || g[i] === tool ? '' : tool;
  if (e.pointerType === 'mouse') { put(i); down = null; }
});
cv.addEventListener('pointermove', e => { if (!run && e.pointerType === 'mouse' && e.buttons === 1 && paint !== null) put(cell(e)); });
addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10) put(down.i); down = paint = null; });
addEventListener('pointercancel', () => { down = paint = null; });
$('tools').addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; tool = t.dataset.t; $('tools').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === t)); });
$('presets').innerHTML = Object.keys(PRESETS).concat('Empty').map(k => `<button type="button">${k}</button>`).join('');
$('presets').addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; if (run) stop(); g = grid(PRESETS[t.textContent] || []); box.scrollLeft = 0; judge(); });
$('watch').addEventListener('click', () => { if (run || (res && res.ok)) watch(); });
$('looks').innerHTML = Object.keys(LOOKS).map((k, i) => `<button type="button" aria-pressed="${!i}">${k}</button>`).join('');
$('looks').addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; look = LOOKS[t.textContent]; $('looks').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === t)); scene(); });
$('boxes').addEventListener('click', () => { boxes = !boxes; $('boxes').setAttribute('aria-pressed', boxes); $('boxkey').hidden = !boxes; $('routekey').hidden = boxes; scene(); });
document.addEventListener('leave', () => { if (run) stop(); });
judge(); const ro = new ResizeObserver(size); ro.observe(box);

// Level clips play only while on screen, and not at all for people who prefer less motion.
if (!still) { const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause())); document.querySelectorAll('.levels video').forEach(v => io.observe(v)); }
}
