// A quick checker for mates in two, small enough to run in the page and in a worker.
// Squares are 0 (a8) to 63 (h1). Pieces are FEN letters, '' for empty. No castling or en passant.
const Mate2 = (() => {
  const T = 'PNBRQK', code = c => c ? T.indexOf(c.toUpperCase()) + 1 + (c === c.toLowerCase() ? 8 : 0) : 0;
  const letter = n => n ? (n > 8 ? T[n - 9].toLowerCase() : T[n - 1]) : '';
  const D8 = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]], KN = [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
  const on = (x, y) => x >= 0 && y >= 0 && x < 8 && y < 8;
  const RAY = [], NTO = [], KTO = [];
  for (let s = 0; s < 64; s++) {
    const x = s & 7, y = s >> 3;
    RAY.push(D8.map(([dx, dy]) => { const r = []; for (let k = 1; on(x + dx * k, y + dy * k); k++) r.push((y + dy * k) * 8 + x + dx * k); return r; }));
    NTO.push(KN.filter(([dx, dy]) => on(x + dx, y + dy)).map(([dx, dy]) => (y + dy) * 8 + x + dx)); KTO.push(RAY[s].filter(r => r.length).map(r => r[0]));
  }
  let b = new Int8Array(64);
  const king = c => b.indexOf(6 + c);                 // c: 0 white, 8 black
  function hit(s, c) {                                // is square s attacked by colour c?
    for (const t of NTO[s]) if (b[t] === 2 + c) return true;
    for (const t of KTO[s]) if (b[t] === 6 + c) return true;
    const x = s & 7, p = c ? s - 8 : s + 8;
    if (p >= 0 && p < 64 && ((x > 0 && b[p - 1] === 1 + c) || (x < 7 && b[p + 1] === 1 + c))) return true;
    for (let d = 0; d < 8; d++) for (const t of RAY[s][d]) { const q = b[t]; if (!q) continue; if (q === 5 + c || q === (d < 4 ? 4 : 3) + c) return true; break; }
    return false;
  }
  // Moves are from | to << 6 | promotion << 12.
  function pseudo(c) {
    const out = [];
    for (let s = 0; s < 64; s++) {
      const p = b[s]; if (!p || (p & 8) !== c) continue;
      const k = p & 7, free = t => !b[t] || (b[t] & 8) !== c;
      if (k === 1) {
        const d = c ? 8 : -8, end = c ? 7 : 0, x = s & 7;
        const add = t => { if (t >> 3 === end) for (const pr of [5, 4, 3, 2]) out.push(s | t << 6 | pr << 12); else out.push(s | t << 6); };
        const f = s + d; if (f < 0 || f > 63) continue;
        if (!b[f]) { add(f); if (s >> 3 === (c ? 1 : 6) && !b[f + d]) add(f + d); }
        if (x > 0 && b[f - 1] && (b[f - 1] & 8) !== c) add(f - 1);
        if (x < 7 && b[f + 1] && (b[f + 1] & 8) !== c) add(f + 1);
      } else if (k === 2) { for (const t of NTO[s]) if (free(t)) out.push(s | t << 6); }
      else if (k === 6) { for (const t of KTO[s]) if (free(t)) out.push(s | t << 6); }
      else for (let d = k === 3 ? 4 : 0; d < (k === 4 ? 4 : 8); d++) for (const t of RAY[s][d]) { if (!b[t]) out.push(s | t << 6); else { if (free(t)) out.push(s | t << 6); break; } }
    }
    return out;
  }
  function doing(m, f) {                              // play m, run f, take it back
    const s = m & 63, t = m >> 6 & 63, p = b[s], q = b[t];
    b[s] = 0; b[t] = m >> 12 ? (m >> 12) + (p & 8) : p;
    const r = f(); b[s] = p; b[t] = q; return r;
  }
  const legal = c => pseudo(c).filter(m => doing(m, () => !hit(king(c), 8 - c)));
  const stuck = c => !pseudo(c).some(m => doing(m, () => !hit(king(c), 8 - c)));
  const isMate = m => doing(m, () => hit(king(8), 0) && !hit(king(0), 8) && stuck(8));
  const mates = () => pseudo(0).filter(isMate);
  const anyMate = () => pseudo(0).some(isMate);
  // Black answers to first move m that stop the mate. With one = true, stops at the first.
  let lastRef = -1;
  function answers(m, one) {
    return doing(m, () => {
      const rs = legal(8); if (!rs.length) return hit(king(8), 0) ? [] : [-1];
      if (one) { const i = rs.indexOf(lastRef); if (i > 0) { rs[i] = rs[0]; rs[0] = lastRef; } }
      const out = [];
      for (const r of rs) if (!doing(r, anyMate)) { out.push(r); if (one) { lastRef = r; break; } }
      return out;
    });
  }
  const sq = s => 'abcdefgh'[s & 7] + (8 - (s >> 3)), at = n => 'abcdefgh'.indexOf(n[0]) + 8 * (8 - n[1]);
  function san(m) {                                   // name of a legal move in the current position
    const s = m & 63, t = m >> 6 & 63, p = b[s], c = p & 8, k = p & 7, x = b[t] ? 'x' : '';
    let r;
    if (k === 1) r = (x ? sq(s)[0] + 'x' : '') + sq(t) + (m >> 12 ? '=' + T[(m >> 12) - 1] : '');
    else {
      const tw = legal(c).filter(o => (o >> 6 & 63) === t && (o & 63) !== s && b[o & 63] === p).map(o => sq(o & 63)), f = sq(s);
      r = T[k - 1] + (!tw.length ? '' : tw.every(o => o[0] !== f[0]) ? f[0] : tw.every(o => o[1] !== f[1]) ? f[1] : f) + x + sq(t);
    }
    return r + doing(m, () => hit(king(8 - c), c) ? (stuck(8 - c) ? '#' : '+') : '');
  }
  // 'd4f3' is a move by squares; 'rd6' is a black rook's legal move to d6.
  const find = (s, ms) => s.length === 4 ? (ms.includes(mv(s)) ? mv(s) : -1) : (x => x === undefined ? -1 : x)(ms.find(m => sq(m >> 6 & 63) === s.slice(1, 3) && letter(b[m & 63]) === s[0]));
  const mv = s => at(s.slice(0, 2)) | at(s.slice(2, 4)) << 6;
  const set = a => { b = Int8Array.from(a, code); };
  function legalPosition() {
    const n = {}; let light = [0, 0], darkB = [0, 0];
    for (let s = 0; s < 64; s++) { const p = b[s]; if (!p) continue; n[p] = (n[p] || 0) + 1; const c = p >> 3; if ((p & 7) === 1 && (s < 8 || s > 55)) return 'A pawn can’t stand on the first or last row.'; if ((p & 7) === 3) ((s & 7) + (s >> 3)) % 2 ? darkB[c]++ : light[c]++; }
    if (n[6] !== 1 || n[14] !== 1) return 'Each side needs exactly one king.';
    for (const c of [0, 8]) if ((n[1 + c] || 0) > 8 || (n[2 + c] || 0) > 2 || (n[4 + c] || 0) > 2 || (n[5 + c] || 0) > 1 || light[c >> 3] > 1 || darkB[c >> 3] > 1) return 'That is more pieces than a side starts with.';
    if (hit(king(8), 0)) return 'Black is already in check.';
    return hit(king(0), 8) ? 'White is in check.' : '';
  }
  /* idea: {key, defences:[...], tries:[[move, refutation]...]}.
     Returns what holds and what doesn't. quick = true gives up as soon as the idea itself breaks. */
  function judge(idea, quick) {
    const bad = legalPosition(); if (bad) return {bad};
    const all = legal(0), key = mv(idea.key), R = {key:false, lines:[], tries:[], others:[], threats:[], flight:false};
    if (!all.includes(key)) return quick ? null : {...R, missing:true};
    R.keyName = san(key); R.key = !answers(key, true).length;
    if (quick && !R.key) return null;
    const used = [];
    doing(key, () => {
      const rs = legal(8);
      for (const d of idea.defences) {
        const m = find(d, rs), l = {d, ok:false, mates:[]};
        if (m >= 0) { l.name = san(m); doing(m, () => { const ms = mates(); l.raw = ms; l.mates = ms.map(san); }); l.ok = l.mates.length === 1 && !used.includes(l.mates[0]); used.push(l.mates[0]); }
        R.lines.push(l);
      }
      if (!hit(king(8), 0)) R.threats = mates().map(san);
    });
    if (quick && R.lines.some(l => !l.ok)) return null;
    for (const [t, r] of idea.tries) {
      const m = mv(t), o = {t, r, ok:false};
      if (all.includes(m)) { o.name = san(m); const a = answers(m); doing(m, () => { const w = find(r, legal(8)); o.has = a.includes(w); if (o.has) o.ref = san(w); }); o.ok = a.length === 1 && o.has; o.count = a.length; }
      R.tries.push(o); if (quick && !o.has) return null;
    }
    R.flight = legal(8).some(m => (b[m & 63] & 7) === 6);
    if (quick && R.flight) return null;
    for (const m of all) if (m !== key && !answers(m, true).length) R.others.push(san(m));
    R.whole = R.key && R.lines.every(l => l.ok) && R.tries.every(t => t.has);
    R.flaws = R.others.length + Math.max(0, R.threats.length - 1) + R.tries.reduce((n, t) => n + Math.max(0, (t.count || 1) - 1), 0);
    R.done = R.whole && !R.flaws && !R.flight;
    return R;
  }
  const parse = fen => [...fen.replace(/\//g, '')].flatMap(c => /\d/.test(c) ? Array(+c).fill('') : [c]);
  return {set, judge, parse, sq, at, san, mv, legal, mates, answers, doing, board:() => Array.from(b, letter)};
})();
