// The level bench's rules. The physics and hitboxes are GDWorkbench's own (the files in gdw/); this file only turns the
// drawn grid into a level and looks for a route through it.
const Level = (() => {
  const W = 40, H = 6, U = 30, TPS = GD.PHYS.TPS, ID = {b:1, s:8}, END = {id:211, x:W * U - 60, y:-600, rot:0, props:{}};
  function world(g) {
    const objects = [];
    g.forEach((t, i) => { if (t) objects.push({id:ID[t], x:i % W * U + 15, y:((i / W) | 0) * U + 15, rot:0, props:{}}); });
    return GD.makeWorld([...objects, {...END}], {});
  }
  const copy = GD.cloneState, start = w => GD.startState(w);
  // One tick; press = the button went down now. Returns the same state, moved.
  const step = (w, s, press, held) => { GD.step(w, s, {press, held}); if (s.x >= W * U) s.done = true; return s; };
  const id = s => s.tick + '|' + s.y.toFixed(1) + '|' + s.x.toFixed(1);

  /* Looks for the route with the fewest jumps and puts each one in the middle of its timing window.
     A generator: it yields now and then, so the page stays responsive. Presses are tried on every tick, because some jumps leave only one. */
  function* solve(w) {
    const memo = new Map(), order = [], first = start(w), queue = [first]; let far = 0, work = 0;
    const seen = new Set([id(first)]);
    // Play on from s until the next moment on the ground.
    const go = (s0, press) => {
      const s = copy(s0), p = []; let n = 0;
      do { step(w, s, press && !n, press && !n); p.push({x:s.x, y:s.y, rot:s.rot}); n++; } while (!s.dead && !s.done && !s.grounded);
      work += n; far = Math.max(far, s.x); return {p, s};
    };
    while (queue.length) {
      let k = 0; for (let i = 1; i < queue.length; i++) if (queue[i].tick < queue[k].tick) k = i;
      const s = queue.splice(k, 1)[0], n = {s, walk:go(s, false), jump:go(s, true)};
      memo.set(id(s), n); order.push(n);
      for (const e of [n.walk.s, n.jump.s]) if (!e.dead && !e.done && !seen.has(id(e))) { seen.add(id(e)); queue.push(e); }
      if (work > 1500) { work = 0; yield; }
    }
    const cost = e => e.done ? 0 : e.dead ? Infinity : memo.get(id(e)).m;
    for (const n of order.reverse()) { n.mw = cost(n.walk.s); n.mj = 1 + cost(n.jump.s); n.m = Math.min(n.mw, n.mj); }
    let n = memo.get(id(first));
    if (n.m === Infinity) return {ok:false, far:far / U};
    const path = [{x:first.x, y:first.y, rot:0}], jumps = [];
    for (;;) {
      const run = []; let c = n;
      while (c) { run.push(c); c = c.mw === n.m && !c.walk.s.done ? memo.get(id(c.walk.s)) : null; }
      if (!n.m) { for (const r of run) path.push(...r.walk.p); break; }
      const a = run.findIndex(r => r.mj === n.m); let b = a;
      while (run[b + 1] && run[b + 1].mj === n.m) b++;
      const k = (a + b) >> 1; for (let i = 0; i < k; i++) path.push(...run[i].walk.p);
      const j = run[k]; jumps.push({x:j.s.x, y:j.s.y, tick:j.s.tick, ms:Math.round(((run[b].s.tick - run[a].s.tick) + 1) / TPS * 1000)});
      path.push(...j.jump.p); if (j.jump.s.done) break;
      n = memo.get(id(j.jump.s));
    }
    return {ok:true, path, jumps};
  }
  return {W, H, U, TPS, world, start, step, copy, solve};
})();
