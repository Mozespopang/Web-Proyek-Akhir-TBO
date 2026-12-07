(() => {
'use strict';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---- Smooth scroll (Lenis, with CSS fallback) ---- */
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new Lenis({ duration: 1.1 });
  const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
} else if (!reduce) document.documentElement.style.scrollBehavior = 'smooth';
const nav = $('#nav'), links = $('#links'), burger = $('#burger');
const navH = 80;
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const t = $(a.getAttribute('href'));
  if (!t) return;
  e.preventDefault();
  const y = a.getAttribute('href') === '#top' || a.getAttribute('href') === '#beranda' ? 0 : t.getBoundingClientRect().top + scrollY - navH;
  lenis ? lenis.scrollTo(y, { immediate: reduce }) : scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  links.classList.remove('open'); burger.setAttribute('aria-expanded', 'false');
}));
burger.addEventListener('click', () => burger.setAttribute('aria-expanded', links.classList.toggle('open')));

/* ---- Scroll: progress bar, navbar, hero parallax ---- */
const bar = $('#progress'), hero = $('#heroIn');
let tick = false;
const onScroll = () => {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  nav.classList.toggle('scrolled', y > 20);
  if (!reduce && y < innerHeight) {
    hero.style.transform = `translateY(${y * .15}px) scale(${1 - y / innerHeight * .05})`;
    hero.style.opacity = 1 - y / innerHeight * .8;
  }
  tick = false;
};
addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

/* ---- Active nav link ---- */
const navLinks = $$('.links a');
const spy = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle('active', a.hash === '#' + e.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
$$('main section[id], footer[id]').forEach(s => spy.observe(s));

/* ---- Scroll reveal (staggered within a group) ---- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: .12 });
$$('.reveal').forEach(el => {
  el.style.setProperty('--d', ($$('.reveal', el.parentElement).indexOf(el) * 0.08) + 's');
  reduce ? el.classList.add('in') : io.observe(el);
});

/* ---- Turing Machine simulator: binary incrementer ---- */
if ($('#tape')) {
const W = 44, SIZE = 14, START = 4, INPUT = '1011', BLANK = '_';
// rule key "state,symbol" -> [write, move, next state]
const R = {
  'kanan,0': ['0', 1, 'kanan'], 'kanan,1': ['1', 1, 'kanan'], 'kanan,_': ['_', -1, 'bawa'],
  'bawa,1': ['0', -1, 'bawa'], 'bawa,0': ['1', -1, 'selesai'], 'bawa,_': ['1', -1, 'selesai']
};
const tapeEl = $('#tape'), stateEl = $('#state'), haltEl = $('#halt'), runBtn = $('#run'), speed = $('#speed');
const tbody = $('#rules tbody');
Object.entries(R).forEach(([k, [w, m, n]]) => {
  const [s, r] = k.split(',');
  tbody.insertAdjacentHTML('beforeend', `<tr data-k="${k}"><td>${s}</td><td>${r}</td><td>${w}</td><td>${m > 0 ? 'R' : 'L'}</td><td>${n}</td></tr>`);
});
for (let i = 0; i < SIZE; i++) tapeEl.insertAdjacentHTML('beforeend', '<div class="cell"></div>');
const cells = $$('.cell', tapeEl);
let tape, pos, state, timer = null;

function render(animate = true) {
  cells.forEach((c, i) => { c.textContent = tape[i]; c.classList.toggle('on', i === pos); });
  const center = tapeEl.parentElement.clientWidth / 2;
  tapeEl.style.transition = animate && !reduce ? '' : 'none';
  tapeEl.style.transform = `translateX(${center - (pos + .5) * W}px)`;
  stateEl.textContent = state;
  haltEl.textContent = state === 'selesai' ? 'Selesai. Hasil: ' + tape.join('').replace(/_/g, '') : '';
  $$('tr', tbody).forEach(tr => tr.classList.toggle('on', state !== 'selesai' && tr.dataset.k === state + ',' + tape[pos]));
}
function reset() {
  stop();
  tape = Array(SIZE).fill(BLANK);
  [...INPUT].forEach((ch, i) => tape[START + i] = ch);
  pos = START; state = 'kanan';
  render(false);
}
function step() {
  if (state === 'selesai') return stop();
  const [w, m, n] = R[state + ',' + tape[pos]];
  tape[pos] = w; pos += m; state = n;
  render();
  if (state === 'selesai') stop();
}
const delay = () => 1100 - speed.value * 100;
function stop() { clearInterval(timer); timer = null; runBtn.classList.remove('live'); runBtn.textContent = 'Jalankan'; }
function run() {
  if (timer) return stop();
  if (state === 'selesai') reset();
  runBtn.classList.add('live'); runBtn.textContent = 'Jeda';
  timer = setInterval(step, delay());
}
$('#step').addEventListener('click', () => { stop(); step(); });
runBtn.addEventListener('click', run);
$('#reset').addEventListener('click', reset);
speed.addEventListener('input', () => { if (timer) { clearInterval(timer); timer = setInterval(step, delay()); } });
addEventListener('resize', () => render(false));
reset();
}
})();
