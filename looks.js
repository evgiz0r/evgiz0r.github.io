// Decoration sets for the level strip, drawn for this page (no game art). They change what you see, never the hitboxes.
// Each: colours, plus back(c, w, h, U), block(c, x, y, U, open) and spike(c, x, y, U); x, y = the cell's top left.
const LOOKS = (() => {
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const poly = (c, pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.fillStyle = fill; c.fill(); };
  const edge = (c, x, y, U, open, col, w) => { c.fillStyle = col; if (open.t) c.fillRect(x, y, U, w); if (open.b) c.fillRect(x, y + U - w, U, w); if (open.l) c.fillRect(x, y, w, U); if (open.r) c.fillRect(x + U - w, y, w, U); };
  const flat = {
    sky:['#3b2a63', '#6a3d7c'], ground:'#21152f', line:'#ff8a5c', route:'#7ff0d0',
    back(c, w, h, U) { c.fillStyle = 'rgba(255,255,255,.05)'; for (let x = 0; x < w; x += 2 * U) c.fillRect(x, 0, U, h); },
    block(c, x, y, U) { c.fillStyle = '#2a1b3d'; c.fillRect(x, y, U, U); c.strokeStyle = '#ff8a5c'; c.lineWidth = 1.5; c.strokeRect(x + 1.5, y + 1.5, U - 3, U - 3); },
    spike(c, x, y, U) { poly(c, [[x + 1, y + U], [x + U / 2, y + 1], [x + U - 1, y + U]], '#fff'); }
  };
  const city = {
    sky:['#111a4a', '#7a3f9e'], ground:'#0b0f2b', line:'#3fe0ff', route:'#ffe14d',
    back(c, w, h, U) {
      c.fillStyle = '#fff3c9'; c.beginPath(); c.arc(w * .8, U * 1.7, U * .95, 0, 7); c.fill(); c.fillStyle = '#2a2262'; c.beginPath(); c.arc(w * .8 + U * .4, U * 1.45, U * .8, 0, 7); c.fill();
      const r = rnd(41); c.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { c.globalAlpha = .3 + r() * .6; c.fillRect(r() * w, r() * h * .55, 1.6, 1.6); } c.globalAlpha = 1;
      for (const [col, top, win] of [['#3a2f7d', 4.6, '#6d5fc0'], ['#1f1c55', 3, '#ffd36b']]) for (let x = -U; x < w;) {
        const bw = U * (1.3 + r() * 1.6), bh = U * (top * .45 + r() * top * .6); c.fillStyle = col; c.fillRect(x, h - bh, bw, bh);
        if (r() > .6) c.fillRect(x + bw / 2 - 1, h - bh - U * .7, 2, U * .7);
        c.fillStyle = win; for (let a = x + U * .25; a < x + bw - U * .25; a += U * .38) for (let b = h - bh + U * .25; b < h - U * .2; b += U * .42) if (r() > .55) c.fillRect(a, b, U * .15, U * .2);
        x += bw + U * r() * .5;
      }
    },
    block(c, x, y, U, open) {
      c.fillStyle = '#10133a'; c.fillRect(x, y, U, U); c.fillStyle = '#2d3a8c'; c.fillRect(x + U * .2, y + U * .28, U * .22, U * .44); c.fillStyle = '#ffd36b'; c.fillRect(x + U * .58, y + U * .28, U * .22, U * .44);
      edge(c, x, y, U, open, '#3fe0ff', Math.max(2, U * .09));
    },
    spike(c, x, y, U) { poly(c, [[x + 1, y + U], [x + U / 2, y + 1], [x + U - 1, y + U]], '#ff4fa3'); poly(c, [[x + U * .3, y + U], [x + U / 2, y + U * .52], [x + U * .7, y + U]], '#ffd0e6'); }
  };
  const forge = {
    sky:['#5e0f1f', '#ff7a2e'], ground:'#2b0a10', line:'#ffd45e', route:'#ffffff',
    back(c, w, h, U) {
      const r = rnd(7); c.fillStyle = '#ffcf5a'; c.globalAlpha = .35; c.beginPath(); c.arc(w * .3, h, U * 4.6, 0, 7); c.fill(); c.globalAlpha = 1;
      for (let x = 0; x < w; x += U * 5) {
        c.fillStyle = '#a32a24'; for (let k = 0; k < 3; k++) poly(c, [[x + k * U, h], [x + k * U, h - U * 2.6], [x + (k + 1) * U, h - U * 1.9], [x + (k + 1) * U, h]], '#a32a24');
        const hh = U * (3.4 + r() * 1.4); poly(c, [[x + U * 3.5, h], [x + U * 3.7, h - hh], [x + U * 4.3, h - hh], [x + U * 4.5, h]], '#8c1f22'); c.fillStyle = '#ffcf5a'; c.fillRect(x + U * 3.64, h - hh, U * .72, U * .14);
        c.fillStyle = '#5e0f1f'; c.globalAlpha = .4; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x + U * (4.1 + k * .5), h - hh - U * (.4 + k * .42), U * (.3 + k * .13), 0, 7); c.fill(); } c.globalAlpha = 1;
      }
      c.fillStyle = '#ffe08a'; for (let i = 0; i < 60; i++) { const z = 1 + r() * 2.4; c.fillRect(r() * w, r() * h, z, z); }
    },
    block(c, x, y, U, open) {
      c.fillStyle = '#7d2a20'; c.fillRect(x, y, U, U); c.fillStyle = '#4c1414'; const j = Math.max(1, U * .06);
      for (const k of [.33, .66]) c.fillRect(x, y + U * k, U, j); c.fillRect(x + U * .5, y, j, U * .33); c.fillRect(x + U * .22, y + U * .33, j, U * .33); c.fillRect(x + U * .74, y + U * .33, j, U * .33); c.fillRect(x + U * .5, y + U * .66, j, U * .34);
      edge(c, x, y, U, {l:open.l, r:open.r, b:open.b}, '#4c1414', 2); if (open.t) { c.fillStyle = '#ffb02e'; c.fillRect(x, y, U, U * .16); c.fillStyle = '#fff0b0'; c.fillRect(x, y, U, U * .05); }
    },
    spike(c, x, y, U) {
      const flame = (s, col) => { const m = x + U / 2, b = y + U; c.beginPath(); c.moveTo(m - U * .46 * s, b); c.quadraticCurveTo(m - U * .42 * s, b - U * .45 * s, m, b - U * .97 * s); c.quadraticCurveTo(m + U * .42 * s, b - U * .45 * s, m + U * .46 * s, b); c.closePath(); c.fillStyle = col; c.fill(); };
      flame(1, '#c3160f'); flame(.74, '#ff9a1f'); flame(.42, '#fff3b0');
    }
  };
  const snow = {
    sky:['#5fb4ee', '#e6f6ff'], ground:'#ffffff', line:'#9fd0ee', route:'#b3125f',
    back(c, w, h, U) {
      const r = rnd(19); for (let x = -2 * U; x < w; x += U * 5.4) { const m = U * (3.4 + r() * 1.8), a = U * 4.2; poly(c, [[x, h], [x + a, h - m], [x + 2 * a, h]], '#8fbfe0'); const k = .36; poly(c, [[x + a - a * k, h - m + m * k], [x + a, h - m], [x + a + a * k, h - m + m * k], [x + a + a * .16, h - m + m * .27], [x + a - U * .1, h - m + m * .42], [x + a - a * .17, h - m + m * .28]], '#fff'); }
      for (let x = U * .4; x < w; x += U * (1.2 + r() * 2.6)) { const z = U * (.8 + r() * .8); c.fillStyle = '#9db4c4'; c.fillRect(x - z * .07, h - z * .25, z * .14, z * .25); for (let k = 0; k < 3; k++) { const b = h - z * (.2 + k * .38), q = z * (.42 - k * .09); poly(c, [[x - q, b], [x, b - z * .62], [x + q, b]], '#86bcc4'); poly(c, [[x - q * .42, b - z * .36], [x, b - z * .62], [x + q * .42, b - z * .36]], '#fff'); } }
      c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { c.beginPath(); c.arc(r() * w, r() * h, 1 + r() * 1.6, 0, 7); c.fill(); }
    },
    block(c, x, y, U, open) {
      c.fillStyle = '#4b8fd0'; c.fillRect(x, y, U, U); poly(c, [[x + U * .12, y + U * .9], [x + U * .62, y + U * .2], [x + U * .8, y + U * .2], [x + U * .3, y + U * .9]], '#7fb6e6'); edge(c, x, y, U, {l:open.l, r:open.r, b:open.b}, '#2c67a6', 2);
      if (open.t) { c.fillStyle = '#fff'; c.fillRect(x, y, U, U * .2); for (const [k, z] of [[.2, .17], [.52, .24], [.83, .15]]) { c.beginPath(); c.arc(x + U * k, y + U * .18, U * z, 0, Math.PI); c.fill(); } }
    },
    spike(c, x, y, U) { const b = y + U, m = x + U / 2; poly(c, [[x + 1, b], [m, y + 1], [x + U - 1, b]], '#0c3a78'); poly(c, [[x + U * .16, b - 1], [m, y + U * .2], [m, b - 1]], '#4fa3ea'); poly(c, [[m, y + U * .2], [x + U * .84, b - 1], [m, b - 1]], '#1d63b8'); }
  };
  return {'Plain layout':flat, 'Night city':city, 'Forge':forge, 'Snow':snow};
})();
