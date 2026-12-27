// The opening picture of the Geometry Dash bench: a short level, and the solver's own route drawn through it. Nothing here can be played.
{
const cv = document.getElementById('route'), c = cv.getContext('2d'), {W, H, world, solve} = Level, B = Level.U, S = 60, GROUND = 480, LEFT = 48;
const ROWS = ['...............##', '...........###.##', '......##...###.##', '......##^^^###^##'], still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const g = Array(W * H).fill(''); ROWS.forEach((r, i) => [...r].forEach((t, x) => { g[(ROWS.length - 1 - i) * W + x] = t === '#' ? 'b' : t === '^' ? 's' : ''; }));
const X = x => LEFT + x / B * S, Y = y => GROUND - y / B * S; let w = null, res = null, raf = 0;
function draw(to) {
  c.fillStyle = '#3b2a63'; c.fillRect(0, 0, 960, 600); c.fillStyle = '#463070'; for (let x = 0; x < 960; x += 192) c.fillRect(x, 0, 96, GROUND);
  c.fillStyle = '#21152f'; c.fillRect(0, GROUND, 960, 120); c.fillStyle = '#ff8a5c'; c.fillRect(0, GROUND, 960, 5);
  g.forEach((t, i) => { if (!t) return; const x = LEFT + i % W * S, y = GROUND - (i / W | 0) * S;
    if (t === 'b') { c.fillStyle = '#2a1b3d'; c.fillRect(x, y - S, S, S); c.strokeStyle = '#ff8a5c'; c.lineWidth = 3; c.strokeRect(x + 3, y - S + 3, S - 6, S - 6); }
    else { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x + 3, y); c.lineTo(x + S / 2, y - S + 4); c.lineTo(x + S - 3, y); c.fill(); } });
  c.strokeStyle = '#7ff0d0'; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath(); res.path.forEach((p, i) => { if (p.x <= to) c[i ? 'lineTo' : 'moveTo'](X(p.x), Y(p.y)); }); c.stroke();
  c.font = '600 30px Figtree, sans-serif'; c.textAlign = 'center';
  for (const j of res.jumps) { if (j.x > to || X(j.x) > 930) continue; const t = j.ms > 990 ? 'any time' : j.ms + ' ms', n = c.measureText(t).width + 20, x = Math.min(950 - n / 2, Math.max(n / 2 + 10, X(j.x))), y = Y(j.y) - 78;
    c.fillStyle = '#7ff0d0'; c.beginPath(); c.arc(X(j.x), Y(j.y), 12, 0, 7); c.fill(); c.fillStyle = '#1a1026'; c.fillRect(x - n / 2, y, n, 42); c.fillStyle = '#fff'; c.fillText(t, x, y + 31); }
}
let to = 0;
document.addEventListener('pane', e => {
  cancelAnimationFrame(raf); if (e.detail.view !== 'geometry-dash' || e.detail.tab !== 'what') return;
  if (!res) { w = world(g); const it = solve(w); let r; do r = it.next(); while (!r.done); res = r.value; }
  const end = 17 * B; let t0 = 0; to = still ? end : 0; draw(to); if (still) return;
  const f = t => { t0 ||= t; to = Math.min(end, (t - t0) / 3500 * end); draw(to); if (to < end) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f);
});
}
