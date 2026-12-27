// The whole workflow on a made-up example: read the rules, solve them, run the result, collect what happened.
{
const $ = id => document.getElementById(id), RUNS = 40, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const RULES = ['kind: read, write', 'size: 1 to 8', 'if write, size is even'];
const cards = [...document.querySelectorAll('#flow [data-s]')], light = n => cards.forEach(c => c.classList.toggle('now', +c.dataset.s === n));

// Reader: text in, fields and rules out.
function read(lines) {
  const fields = {}, rules = [];
  for (const l of lines) {
    let m;
    if (m = l.match(/^(\w+): (\d+) to (\d+)$/)) fields[m[1]] = Array.from({length: m[3] - m[2] + 1}, (_, i) => +m[2] + i);
    else if (m = l.match(/^(\w+): (.+)$/)) fields[m[1]] = m[2].split(', ');
    else if (m = l.match(/^if (\w+), (\w+) is even$/)) { const [, v, f] = m; rules.push(t => !Object.values(t).includes(v) || t[f] % 2 === 0); }
  }
  return {fields, rules};
}
// Solver: every combination that keeps all the rules.
const combos = ({fields}) => Object.entries(fields).reduce((all, [f, vs]) => all.flatMap(t => vs.map(v => ({...t, [f]: v}))), [{}]);
const solve = m => combos(m).filter(t => m.rules.every(r => r(t)));
// The thing being tested, with a planted bug: a write of 8 never says it is done.
const design = t => Array.from({length: 11}, (_, i) => ({busy: i > 0 && i <= t.size, done: i === t.size + 1 && !(t.kind === 'write' && t.size === 8)}));

const model = read(RULES), cases = solve(model), name = t => `${t.kind} ${t.size}`;
$('f-code').textContent = RULES.join('\n');
$('f-cover').innerHTML = cases.map(t => `<i title="${name(t)}"></i>`).join(''); $('f-runs').innerHTML = '<i></i>'.repeat(RUNS);
$('f-tests').innerHTML = '<i></i>'.repeat(combos(model).length);
const cells = [...$('f-cover').children], dots = [...$('f-runs').children];
const wave = (tr, k, y) => 'M0 ' + (tr[0][k] ? y - 11 : y) + tr.map((s, i) => `V${s[k] ? y - 11 : y}H${(i + 1) * 10}`).join('');

let seen, bad, run = 0, wake = 0;
function clear() {
  seen = new Set(); bad = []; dots.forEach(d => d.className = ''); cells.forEach(c => c.className = '');
  for (const k of ['read', 'solve', 'cover', 'trace', 'fail']) $('f-' + k + 's').textContent = '\u00a0'; $('f-wave').innerHTML = $('f-tree').textContent = ''; for (const d of $('f-tests').children) d.className = '';
}
const showRead = () => { $('f-tree').textContent = Object.entries(model.fields).map(([f, v]) => `${f}: ${v.length} values`).join('\n'); $('f-reads').textContent = `${Object.keys(model.fields).length} fields and ${model.rules.length} rule found`; };
const showSolve = () => { const c = combos(model); c.forEach((t, i) => $('f-tests').children[i].className = model.rules.every(r => r(t)) ? 'ok' : ''); $('f-solves').textContent = `${cases.length} valid out of ${c.length}`; };
function one(i) {
  const k = Math.floor(Math.random() * cases.length), t = cases[k], tr = design(t), ok = tr.some(s => s.done);
  dots[i].className = ok ? 'ok' : 'no'; seen.add(k); cells[k].className = 'ok'; if (!ok) bad.push(t);
  $('f-count').textContent = `${i + 1} of ${RUNS}, now ${name(t)}`;
  $('f-covers').textContent = `${seen.size} of ${cases.length} cases seen`;
  $('f-traces').textContent = `${i + 1} recorded`; $('f-wave').innerHTML = `<path d="${wave(tr, 'busy', 15)}"/><path class="d" d="${wave(tr, 'done', 33)}"/>`;
  $('f-fails').textContent = bad.length ? `${bad.length}, all on ${name(bad[0])}` : 'None yet';
}
const end = () => { $('f-count').textContent = `${RUNS} tests run`; if (!bad.length) $('f-fails').textContent = 'None this time'; light(-1); $('flowrun').textContent = 'Run it again'; };
const all = () => { clear(); showRead(); showSolve(); for (let i = 0; i < RUNS; i++) one(i); end(); };
const stop = () => { run++; clearTimeout(wake); };
async function play() {
  stop(); if (still) { all(); return; }
  const mine = run, pause = ms => new Promise(r => wake = setTimeout(() => run === mine && r(), ms));
  clear(); $('f-count').textContent = '\u00a0'; $('flowrun').textContent = 'Start over';
  light(0); await pause(800); light(1); showRead(); await pause(900); light(2); showSolve(); await pause(900); light(3);
  for (let i = 0; i < RUNS; i++) { one(i); if (i === 6) light(4); await pause(95); }
  end();
}
$('flowrun').addEventListener('click', play);
document.addEventListener('leave', stop);
document.addEventListener('pane', e => { if (e.detail.view === 'engineering') play(); });
all();
}
