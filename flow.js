// The path from a goal to a running system and back. It walks by itself; a tap picks a step.
{
const TELL = [
  'What should get better, for whom, and how we’ll know that it did.',
  'Which parts the system has, and what each one promises the others.',
  'Every part has an owner: a person, or an AI that a person manages and checks.',
  'One tool reads the language that people describe their tests in.',
  'From that description, a tool builds the engine that does the work.',
  'Another tool runs it, many times over, on the design being tested.',
  'More tools collect what was covered, what happened and what broke.',
  'The results show what to fix or build next, and the path starts again.'];
const all = [...document.querySelectorAll('#flow button')], nodes = [...all.slice(0, 3), ...all.slice(4), all[3]], say = document.getElementById('flowsay'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
let wake = 0;
const pick = n => { nodes.forEach((b, i) => b.setAttribute('aria-pressed', i === n)); say.textContent = TELL[n]; };
const stop = () => clearTimeout(wake), walk = n => { pick(n); wake = setTimeout(() => walk((n + 1) % nodes.length), 3600); };
nodes.forEach((b, i) => b.addEventListener('click', () => { stop(); pick(i); }));
document.addEventListener('leave', stop);
document.addEventListener('pane', e => { stop(); if (e.detail.view === 'engineering' && !still) walk(0); });
pick(0);
}
