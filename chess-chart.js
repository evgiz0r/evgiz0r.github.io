// The tools made for composing chess problems, each one working on the same small position. They really run here.
{
const BLUE = '#2b50e0', RED = '#f0503c', S = 45, M = Mate2;
const DONE = '2R3Q1/8/K1Np1p2/2k5/8/8/8/8', DRAFT = '2R3Q1/8/K1Np4/2k5/8/8/8/8';
const NAME = {p:'pawn', n:'knight', b:'bishop', r:'rook', q:'queen', k:'king'};
const at = n => ['abcdefgh'.indexOf(n[0]), 8 - n[1]];

class Board {
  constructor(svg) {
    svg.innerHTML = Array.from({length:64}, (_, i) => `<rect x="${i % 8 * S}" y="${(i >> 3) * S}" width="${S}" height="${S}" fill="${(i + (i >> 3)) % 2 ? '#8fa5f3' : '#dfe6ff'}"/>`).join('') + '<g></g><g></g><g></g>';
    [this.rings, this.layer, this.top] = svg.querySelectorAll('g'); this.men = [];
  }
  put(m, o = 1) { m.el.style.transform = `translate(${m.x * S}px,${m.y * S}px)`; m.el.style.opacity = o; }
  // Pieces that stay or shift are matched with the nearest of their kind, so they slide instead of blinking.
  place(fen) {
    const want = M.parse(fen).map((t, i) => ({t, x:i & 7, y:i >> 3})).filter(p => p.t), left = this.men.slice();
    const pairs = want.flatMap(w => left.filter(m => m.t === w.t).map(m => ({w, m, d:Math.hypot(w.x - m.x, w.y - m.y)}))).sort((a, b) => a.d - b.d);
    for (const {w, m} of pairs) if (!w.el && left.includes(m)) { w.el = m.el; left.splice(left.indexOf(m), 1); }
    for (const w of want) if (!w.el) { w.el = document.createElementNS('http://www.w3.org/2000/svg', 'g'); w.el.setAttribute('class', 'man pc ' + (w.t < 'a' ? 'w' : 'b')); w.el.innerHTML = PIECE[w.t.toLowerCase()]; this.layer.append(w.el); }
    left.forEach(m => m.el.remove()); this.men = want; want.forEach(w => this.put(w)); this.mark();
  }
  on(s) { const [x, y] = at(s); return this.men.find(m => m.x === x && m.y === y); }
  move(mv) { const m = this.on(mv.slice(0, 2)), hit = this.on(mv.slice(2)); if (hit) { hit.el.remove(); this.men.splice(this.men.indexOf(hit), 1); } [m.x, m.y] = at(mv.slice(2)); this.layer.append(m.el); this.put(m); }
  // rings: squares to colour. lines: [from, to, colour, dashed];
  mark(rings = [], lines = []) {
    this.rings.innerHTML = rings.map(q => { const [x, y] = at(q); return `<rect x="${x * S}" y="${y * S}" width="${S}" height="${S}" fill="#ffc62e"/>`; }).join('');
    this.top.innerHTML = lines.map(([a, b, col, dash]) => {
      const [x0, y0] = at(a), [x1, y1] = at(b), dx = x1 - x0, dy = y1 - y0, n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n;
      const X0 = (x0 + .5 + ux * .42) * S, Y0 = (y0 + .5 + uy * .42) * S, X1 = (x1 + .5 - ux * .2) * S, Y1 = (y1 + .5 - uy * .2) * S, bx = X1 - ux * 13, by = Y1 - uy * 13;
      return `<path d="M${X0} ${Y0}L${bx} ${by}" stroke="${col}" stroke-width="5" fill="none"${dash ? ' stroke-dasharray="9 6"' : ''}/><path d="M${X1} ${Y1}L${bx - uy * 8} ${by + ux * 8}L${bx + uy * 8} ${by - ux * 8}z" fill="${col}"/>`;
    }).join('');
  }
}
const words = (m, b) => { const s = M.sq(m & 63), t = M.sq(m >> 6 & 63); return `${NAME[b[m & 63].toLowerCase()]} ${b[m >> 6 & 63] ? 'takes' : 'to'} ${t}`; };

const near = s => { const x = s & 7, y = s >> 3, r = []; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if ((i || j) && x + i >= 0 && x + i < 8 && y + j >= 0 && y + j < 8) r.push((y + j) * 8 + x + i); return r; };
const works = a => { M.set(a); if (M.judge({key:'a1a1', defences:[], tries:[]}).bad) return []; return M.legal(0).filter(m => !M.answers(m, true).length); };
const arrow = (m, col, dash) => [M.sq(m & 63), M.sq(m >> 6 & 63), col, dash];

async function solver(c) {
  const a = M.parse(DRAFT), good = works(a), b = M.board(), all = M.legal(0); c.b.place(DRAFT);
  for (const [i, m] of all.entries()) { const ok = good.includes(m); c.b.mark([], [arrow(m, ok ? BLUE : RED)]); c.say(`Move ${i + 1} of ${all.length}: ${words(m, b)} ${ok ? 'works.' : 'fails.'}`); await c.wait(ok ? 1300 : 130); }
  c.b.mark([], good.map(m => arrow(m, BLUE))); c.say(`It tried all ${all.length} first moves against every reply. ${good.length === 2 ? 'Two' : good.length} of them work, so this puzzle is broken.`);
}
async function critic(c) {
  const a = M.parse(DRAFT), good = works(a), b = M.board(), k = b.indexOf('k'); c.b.place(DRAFT); c.say('');
  const runs = M.legal(8).filter(m => (m & 63) === k), check = good.filter(m => M.san(m).endsWith('+')), takes = good.filter(m => b[m >> 6 & 63]);
  const idle = b.map((p, i) => i).filter(i => b[i] && b[i] !== 'K' && b[i] === b[i].toUpperCase()).filter(i => { const x = a.slice(); x[i] = ''; return works(x).length > 0; });
  const rows = [[good.length === 1, good.length === 1 ? 'Only one first move works' : `${good.length === 2 ? 'Two' : good.length} first moves work, and there should be one`, [], good.map(m => arrow(m, RED))],
    [!check.length, check.length ? 'It starts with a check, which is too obvious' : 'It doesn’t start with an obvious check', [M.sq(k)], []],
    [!takes.length, takes.length ? 'It starts by taking a piece' : 'It doesn’t start by taking a piece', [], good.map(m => arrow(m, BLUE))],
    [!runs.length, runs.length ? 'The black king can still run' : 'The black king is already boxed in', near(k).map(M.sq), []],
    [!idle.length, idle.length ? 'A white piece has nothing to do' : 'Every white piece is needed', b.flatMap((p, i) => 'QRBN'.includes(p) && p ? [M.sq(i)] : []), []]];
  for (const [ok, t, sq, l] of rows) { c.b.mark(sq, l); c.row(ok, t); await c.wait(1500); }
  c.b.mark([], good.map(m => arrow(m, RED)));
}
async function search(c) {
  const a = M.parse(DRAFT), want = M.at('f6'); let n = 0, ok = 0; c.b.place(DRAFT);
  for (const p of 'PpnbrNBR') { let show = null;
    for (let s = 0; s < 64; s++) {
      if (a[s] || (p.toUpperCase() === 'P' && (s < 8 || s > 55))) continue; const x = a.slice(); x[s] = p; n++;
      if (works(x).length === 1 && !M.mates().length) { ok++; show = [x, s]; }
      if (s % 4 === 0) { c.b.place(toFen(show ? show[0] : x)); c.b.mark([M.sq(show ? show[1] : s)]); show = null; c.say(`${n} positions tried, ${ok} that work.`); await c.wait(45); }
    } }
  c.b.place(DONE); c.b.mark(['f6']); c.say(`${n} positions tried, and ${ok} have one right first move. This one adds a black pawn. Choosing the best is still up to a person.`);
}
async function reader(c) {
  c.b.place(DONE); await c.wait(500); for (const [m, t] of [['g8b3', 'White moves the queen.'], ['d6d5', 'Black pushes a pawn.'], ['b3b4', 'Checkmate. Why can’t the king get away?']]) { c.b.move(m); c.b.mark([m.slice(0, 2), m.slice(2)]); c.say(t); await c.wait(1300); }
  // Who covers a square: take the king off, stand a black pawn there and see which white pieces could take it.
  const a = Array(64).fill(''); c.b.men.forEach(p => a[p.y * 8 + p.x] = p.t); const k = a.indexOf('k'), cover = s => { const x = a.slice(); x[k] = ''; x[s] = 'n'; x[k === 0 ? 63 : 0] ||= 'k'; M.set(x); return M.legal(0).filter(m => (m >> 6 & 63) === s).map(m => m & 63); };
  const list = [k, ...near(k)];
  for (const s of list) {
    const own = s !== k && a[s] && a[s] !== a[s].toUpperCase(), by = own ? [] : cover(s), q = M.sq(s);
    c.b.mark([q], by.map(f => [M.sq(f), q, BLUE])); c.say(own ? `${q}: Black’s own ${NAME[a[s]]} is in the way.` : `${q}: covered by the ${by.map(f => NAME[a[f].toLowerCase()]).join(' and the ')}.`); await c.wait(1150);
  }
  c.b.mark(list.map(M.sq)); c.say('Every square is covered or blocked. An AI reading the board by itself often gets this wrong.');
}
const toFen = a => { let s = ''; for (let y = 0; y < 8; y++) { let e = 0; for (let x = 0; x < 8; x++) { const p = a[y * 8 + x]; if (p) { s += (e || '') + p; e = 0; } else e++; } s += (e || '') + (y < 7 ? '/' : ''); } return s; };

const TOOLS = [
  {name:'Solver', gap:'An AI will happily tell you a puzzle works when it doesn’t.', text:'The solver plays every first move against every reply, so nobody has to trust a guess.', fen:DRAFT, go:'Run it', play:solver},
  {name:'Critic', gap:'An AI can’t tell a good puzzle from a bad one.', text:'The critic holds the rules a judge goes by, written down one at a time from real judging.', fen:DRAFT, go:'Run it', play:critic},
  {name:'Search', gap:'Fixing a puzzle by hand is slow, and an AI’s guesses rarely land.', text:'The search adds a piece on every square and keeps what works.', fen:DRAFT, go:'Run it', play:search},
  {name:'Reader', gap:'An AI loses track of which piece guards which square.', text:'The reader spells it out, square by square, so the AI can reason about the position.', fen:DONE, go:'Run it', play:reader},
  {name:'Notebook', gap:'An AI forgets everything when a session ends.', text:'The notebook keeps what was learned: 872 lessons so far, and 8,202 published problems to compare with. The next session starts from there.', notes:['Correct isn’t the same as good.', 'When small fixes keep failing, rebuild a whole side.', 'Every piece must earn its place.']}
];

// What a step's move is called: "White knight to b5".
function label(s) {
  const a = M.parse(s.fen); if (s.pre) shift(a, s.pre); if (s.before) s.before.forEach(m => shift(a, m));
  const f = M.at(s.mv.slice(0, 2)), t = M.at(s.mv.slice(2));
  return `${a[f] < 'a' ? 'White' : 'Black'} ${NAME[a[f].toLowerCase()]} ${a[t] ? 'takes' : 'to'} ${M.sq(t)}`;
}
const shift = (a, m) => { a[M.at(m.slice(2))] = a[M.at(m.slice(0, 2))]; a[M.at(m.slice(0, 2))] = ''; };

const $ = id => document.getElementById(id), root = $('chart'), film = $('film'); let running = null;
const quit = () => { if (running) { const r = running; running = null; r.stop(); } };
document.addEventListener('leave', quit);
// Plays one diagram: its fixed moves, or a run of its own. A second press stops it.
function player(d, svg, btn, out, box, list) {
  const b = new Board(svg), go = d.go || 'Play', key = {}, rest = () => { b.place(d.fen); b.mark(d.ring, d.lines); };
  // Moves played since the last fresh start, so a step can be shown on its own.
  (d.steps || []).forEach((s, n) => { s.fen = d.fen; s.before = s.reset ? [] : [...d.steps[n - 1].before, ...[d.steps[n - 1].pre, d.steps[n - 1].mv].filter(Boolean)]; });
  rest(); btn.textContent = go;
  return btn.onclick = async () => {
    const mine = running && running.key === key; quit(); if (mine) return;
    const run = running = {key, stop() { clearTimeout(this.t); btn.textContent = go; box.classList.remove('on'); rest(); out.textContent = ''; if (list) list.innerHTML = ''; }};
    box.classList.add('on'); btn.textContent = 'Stop'; if (list) list.innerHTML = '';
    // Once stopped, a waiting run never wakes up again.
    const c = {b, row:(ok, t) => list.insertAdjacentHTML('beforeend', `<li${ok ? '' : ' class="no"'}>${t}</li>`), say:t => out.textContent = t, wait:ms => new Promise(r => run.t = setTimeout(() => running === run && r(), ms))};
    if (d.steps) for (const s of d.steps) {
      if (s.reset) { b.place(s.fen); if (s.pre) b.move(s.pre); b.layer.getBoundingClientRect(); await c.wait(500); }
      b.move(s.mv); b.mark([s.mv.slice(0, 2), s.mv.slice(2)], s.lines); c.say(`${label(s)}. ${s.say}`); await c.wait(2100 + s.say.length * 25);
    } else await d.play(c);
    if (running === run) { running = null; btn.textContent = 'Play again'; box.classList.remove('on'); }
  };
}
TOOLS.forEach((d, i) => {
  const li = document.createElement('li');
  li.innerHTML = `<div class="pic">${d.notes ? `<div class="notes">${d.notes.map(t => `<p>${t}</p>`).join('')}</div>` : `<div class="board"><svg viewBox="0 0 360 360" role="img" aria-label="Chess board for the ${d.name.toLowerCase()}"></svg></div>`}</div><div class="ctl"><h3>${d.name}</h3><p class="gap">${d.gap}</p><p>${d.text}</p>${d.notes ? '' : '<div class="bar"><button type="button" class="main"></button><p class="say" role="status"></p></div><ul class="out"></ul>'}</div>`;
  root.append(li); if (!d.notes) player(d, li.querySelector('svg'), li.querySelector('.main'), li.querySelector('.say'), li, li.querySelector('.out'));
  film.insertAdjacentHTML('beforeend', `<li><a href="#chess/tools/${i + 1}">${d.name}</a></li>`);
});
player({fen:DONE, go:'Show the solution', steps:[
  {reset:1, mv:'g8b3', say:'The only first move that works.'},
  {mv:'d6d5', say:'One reply.'}, {mv:'b3b4', say:'Checkmate.', lines:[['b4', 'c5', BLUE]]},
  {reset:1, pre:'g8b3', mv:'f6f5', say:'The other reply.'}, {mv:'b3b5', say:'Checkmate.', lines:[['b5', 'c5', BLUE]]}]}, $('demo'), $('demoplay'), $('demosay'), $('demo').closest('.pane'));
// My problems from the World Chess Composition Tournament. Places are from the published awards.
const MINE = [
  {tab:'2008', place:'2nd place, mates in three', who:'8th tournament, with Arieh Grinblat', text:'Two black rooks can take the same pawn. White answers each on the same square, but with a different piece.',
    fen:'8/1KNB4/Q1p2B1b/2pP2rn/1p1rkP1N/1P1pP3/5P2/8', steps:[
    {reset:1, mv:'c7e6', say:'The only first move that works.'}, {mv:'d4d5', say:'One rook takes the pawn.'}, {mv:'a6c6', say:'So the queen takes here.'}, {mv:'h6f8', say:'Black guards one mate.'}, {mv:'e6g5', say:'There is another. Checkmate.', lines:[['c6', 'e4', BLUE]]},
    {reset:1, pre:'c7e6', mv:'g5d5', say:'Now the other rook takes it.'}, {mv:'d7c6', say:'This time the bishop takes.'}, {mv:'h6f8', say:'Black guards again.'}, {mv:'e6g5', say:'Checkmate.'}]},
  {tab:'2013', place:'Shared 3rd place, mates in three', who:'9th tournament, with Arieh Grinblat', text:'White starts with a quiet bishop move. Then each black reply gets a finish of its own.',
    fen:'BB2RR1K/3p4/3p2p1/3PP3/1p1nk3/p2pP2P/1n2NppP/1Q3br1', steps:[
    {reset:1, mv:'b8a7', say:'Quiet, and the only first move that works.'}, {mv:'d4e6', say:'One reply.'}, {mv:'e2g3', say:'Check.'}, {mv:'e4e5', say:'The king runs.'}, {mv:'a7d4', say:'Checkmate, by the bishop.'},
    {reset:1, pre:'b8a7', mv:'d4f5', say:'Another reply.'}, {mv:'e5d6', say:'Check from the rook behind.'}, {mv:'e4f3', say:'The king runs.'}, {mv:'e2d4', say:'Checkmate, by the knight.'},
    {reset:1, pre:'b8a7', mv:'e4e3', say:'The king takes a pawn.'}, {mv:'e5d6', say:'Check again.'}, {mv:'e3d2', say:'The king runs.'}, {mv:'b1c1', say:'Checkmate, by the queen.'}]},
  {tab:'2017', place:'Shared 8th place, longer mates', who:'10th tournament, with Arieh Grinblat', text:'One white knight steps aside to uncover a check, then gives one itself. Then the other knight does the same, and it’s mate.',
    fen:'3RR3/1p3Np1/4Pkp1/1K1P2pP/2p3p1/6nr/2NP1bP1/1B4nr', steps:[
    {reset:1, mv:'e8f8', say:'The only first move that works.'}, {mv:'g3e2', say:'One reply.'}, {mv:'f7h8', say:'The rook gives check.'}, {mv:'f6e5', say:'The king runs.'}, {mv:'h8g6', say:'Now the knight gives check.'}, {mv:'e5e4', say:'The king runs again.'}, {mv:'c2e3', say:'The bishop gives check.'}, {mv:'e4d4', say:'One more step.'}, {mv:'e3f5', say:'Checkmate.'},
    {reset:1, pre:'e8f8', mv:'g1e2', say:'The other knight goes there.'}, {mv:'f7h6', say:'Check, and a different way round.'}, {mv:'f6e5', say:'The king runs.'}, {mv:'h6g4', say:'Check.'}, {mv:'e5e4', say:'The king runs again.'}, {mv:'c2e1', say:'Check from the bishop.'}, {mv:'e4d4', say:'One more step.'}, {mv:'e1f3', say:'Checkmate.'}]}
];
$('mpick').innerHTML = MINE.map((m, i) => `<a class="step" href="#chess/mine/${i + 1}">${m.tab}</a>`).join('');
document.addEventListener('pane', e => {
  if (e.detail.view !== 'chess' || e.detail.tab !== 'mine') return;
  const n = Math.min(MINE.length, Math.max(1, +e.detail.n || 1)) - 1, m = MINE[n];
  $('mplace').textContent = m.place; $('mwho').textContent = m.who; $('mtext').textContent = m.text; $('msay').textContent = '';
  [...$('mpick').children].forEach((a, i) => i === n ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'));
  player({...m, go:'Play the solution', steps:m.steps.map(s => ({...s}))}, $('mboard'), $('mplay'), $('msay'), $('mboard').closest('.pane'));
});
document.addEventListener('pane', e => {
  if (e.detail.view !== 'chess' || e.detail.tab !== 'tools') return;
  const n = Math.min(TOOLS.length, Math.max(1, +e.detail.n || 1)) - 1, set = (a, href, t) => { a.setAttribute('href', href); a.textContent = t; };
  [...root.children].forEach((x, i) => x.classList.toggle('cur', i === n));
  film.querySelectorAll('a').forEach((x, i) => i === n ? x.setAttribute('aria-current', 'step') : x.removeAttribute('aria-current'));
  n ? set($('prev'), `#chess/tools/${n}`, `Back: ${TOOLS[n - 1].name}`) : set($('prev'), '#chess/what', 'Back: What is this?');
  n < TOOLS.length - 1 ? set($('next'), `#chess/tools/${n + 2}`, `Next: ${TOOLS[n + 1].name}`) : set($('next'), '#chess/what', 'Back to the start');
});
}
