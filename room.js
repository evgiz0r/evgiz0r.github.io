// The room: things to poke at, and a short push-in before moving to a bench.
{
const $ = id => document.getElementById(id), scene = $('scene'), hero = $('room');
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, HOME = [0, 0, 1600, 640];

// Chess board in perspective, with a few men on it.
const L = (r, c) => { const y = 376 + r * 6, w = 250 + r * 9; return [(1000 - w / 2 + w * c / 8).toFixed(1), y]; };
let s = '';
for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) s += `<path d="M${L(r, c)}L${L(r, c + 1)}L${L(r + 1, c + 1)}L${L(r + 1, c)}z" fill="${(r + c) % 2 ? '#2b50e0' : '#fff'}"/>`;
$('persp').innerHTML = s;
$('men').innerHTML = [['r','b',1,1],['k','b',2,4],['b','b',2,6],['p','b',4,3],['q','w',5,5],['p','w',6,1],['k','w',7,3]].map(([t, c, r, f]) => {
  const [x, y] = L(r, f + .5), z = 52 + r * 4;
  return `<svg x="${x - z / 2}" y="${y - z * .82}" width="${z}" height="${z}" viewBox="0 0 45 45" class="pc ${c}">${PIECE[t]}</svg>`;
}).join('');
$('knight').innerHTML = PIECE.n;

const dark = () => getComputedStyle(hero).colorScheme === 'dark' || (getComputedStyle(hero).colorScheme !== 'light' && matchMedia('(prefers-color-scheme:dark)').matches);
const lamp = () => { hero.dataset.light = (hero.dataset.light ? hero.dataset.light === 'off' : dark()) ? 'on' : 'off'; };
$('lamp').addEventListener('click', lamp);
$('lamp').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lamp(); } });

const glide = (from, to, D, done) => { const t0 = performance.now(), f = t => { const k = Math.min(1, (t - t0) / D), z = k * k * (3 - 2 * k); scene.setAttribute('viewBox', from.map((v, i) => v + (to[i] - v) * z).join(' ')); k < 1 ? requestAnimationFrame(f) : done && done(); }; requestAnimationFrame(f); };
const views = [...document.querySelectorAll('.view')]; let box = null, was = '';
// The address says which bench, tab and step is open (#chess/making/2), so the back button goes back one step at a time.
function show() {
  const [name, tab, n] = location.hash.slice(1).split('/'), v = views.find(v => v.id === name), old = views.find(v => v.classList.contains('on')), here = v ? location.hash : ''; if (was === here && v === old) return;
  was = here; document.dispatchEvent(new Event('leave'));
  if (v) {
    const panes = [...v.querySelectorAll('.pane')], tabs = [...v.querySelectorAll('[data-tab]')], t = tabs.some(b => b.dataset.tab === tab) ? tab : panes[0].dataset.pane, on = panes.find(p => p.dataset.pane === t) || panes.find(p => p.dataset.pane === 'p');
    panes.forEach(p => p.hidden = p !== on); tabs.forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === t));
    document.dispatchEvent(new CustomEvent('pane', {detail:{view:name, tab:t, n}}));
  } else document.dispatchEvent(new CustomEvent('pane', {detail:{}}));
  if (v === old) return;
  views.forEach(x => { x.classList.toggle('on', x === v); x.inert = x !== v; }); hero.inert = !!v;
  document.title = v ? `${v.querySelector('h2').textContent} | Evgeni Bourd’s workshop` : 'Evgeni Bourd’s workshop'; scrollTo(0, 0);
  if (v) v.querySelector('.back').focus({preventScroll:true, focusVisible:false});
  else { if (old) hero.querySelector(`nav a[href="#${old.id}"]`)?.focus({preventScroll:true, focusVisible:false}); if (box && !still) glide(box, HOME, 420); else scene.setAttribute('viewBox', HOME.join(' ')); box = null; }
}
addEventListener('hashchange', show);
function enter(hash) {
  const st = scene.querySelector(`.station[href="${hash}"]`); if (!st || still) { location.hash = hash; return; }
  box = st.dataset.box.split(' ').map(Number); glide(HOME, box, 380, () => location.hash = hash);
}
hero.addEventListener('click', e => {
  const toy = e.target.closest('[data-toy]');
  if (toy) { const el = toy.querySelector('.hopper,.hang'), c = 'go-' + toy.dataset.toy; el.classList.remove(c); void el.getBoundingClientRect(); el.classList.add(c); return; }
  const a = e.target.closest('a'), href = a && a.getAttribute('href'); if (!href || href[0] !== '#' || e.metaKey || e.ctrlKey) return; e.preventDefault(); enter(href);
});
addEventListener('keydown', e => { if (e.key === 'Escape' && location.hash.length > 1) location.hash = '#room'; });
document.addEventListener('click', e => { const t = e.target.closest('[data-tab]'); if (t) location.hash = `${t.closest('.view').id}/${t.dataset.tab}`; });
const disc = $('discord'), label = disc.textContent;
disc.addEventListener('click', async () => { try { await navigator.clipboard.writeText('genossan'); disc.textContent = 'Name copied'; } catch { disc.textContent = 'Add “genossan”'; } setTimeout(() => disc.textContent = label, 1800); });
views.forEach(v => v.inert = true); show();
}
