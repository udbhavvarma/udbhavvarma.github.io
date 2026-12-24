import { FIRMS, YEARS, allowedHarm, claims, fails, price, testsNeeded, world, worstRate } from './risk.js';

const $ = id => document.getElementById(id);
const make = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
const money = n => `$${n >= 1e9 ? `${+(n / 1e9).toFixed(1)} billion` : n >= 1e6 ? `${+(n / 1e6).toFixed(1)} million` : Math.round(n).toLocaleString('en-US')}`;
const count = n => n.toLocaleString('en-US');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* The pool */
const w = world(), svg = $('bars'), canvas = $('firms'), brush = canvas.getContext('2d');
const share = () => +$('share').value / 100;
const base = price(claims(w, 0));
let list = [], year = 0, picked = false;
const bars = Array.from({ length: YEARS }, (_, i) => {
  const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  r.setAttribute('x', i * 5 + .75); r.setAttribute('width', 3.5); r.setAttribute('y', 0); r.setAttribute('height', 300);
  svg.append(r); return r;
});

function drawFirms() {
  const across = innerWidth < 700 ? 40 : 100, down = FIRMS / across, size = canvas.clientWidth / across, dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = canvas.clientWidth * dpr; canvas.height = size * down * dpr; canvas.style.height = `${size * down}px`;
  brush.scale(dpr, dpr);
  const gap = Math.max(1, size * .18);
  for (let f = 0; f < FIRMS; f++) {
    brush.fillStyle = fails(w, year, f, share()) ? '#ea7440' : '#2b332d';
    brush.beginPath(); brush.roundRect(f % across * size, Math.floor(f / across) * size, size - gap, size - gap, size * .16); brush.fill();
  }
}
function drawYear() {
  bars.forEach((r, i) => r.classList.toggle('on', i === year));
  svg.setAttribute('aria-valuenow', year + 1); svg.setAttribute('aria-valuetext', `Year ${year + 1}, ${list[year]} claims`);
  $('year-line').replaceChildren(make('strong', {}, `Year ${year + 1}`), `: ${list[year]} of ${count(FIRMS)} companies made a claim, costing you ${money(list[year] * 1e6)}.`);
  drawFirms();
}
function drawPool() {
  list = claims(w, share());
  const p = price(list), top = Math.max(100, Math.ceil(p.worst / 100) * 100);
  bars.forEach((r, i) => { r.style.transform = `scaleY(${Math.max(.004, list[i] / top)})`; });
  $('axis-top').textContent = `${top} claims`;
  $('share-out').textContent = share() ? `${$('share').value}%` : 'None';
  $('mean').textContent = p.mean.toFixed(0);
  $('worst').textContent = count(p.worst);
  $('premium').textContent = money(Math.round(p.premium / 100) * 100);
  const years = Math.round(p.worst / p.mean);
  $('takeaway').textContent = share()
    ? `The average year barely moved. The worst one now costs ${money(p.worst * 1e6)}, about ${years} years of normal claims. You have to charge ${(p.premium / base.premium).toFixed(1)} times as much for agents that are no less reliable.`
    : 'When agents fail separately, one year looks much like the next. You can price this. Now move the slider.';
  if (!picked) year = list.indexOf(p.worst);
  drawYear();
}
$('share').addEventListener('input', () => { picked = false; stop(); drawPool(); });
const choose = i => { picked = true; year = Math.max(0, Math.min(YEARS - 1, i)); drawYear(); };
const point = e => choose(Math.floor((e.clientX - svg.getBoundingClientRect().left) / svg.clientWidth * YEARS));
svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { stop(); point(e); } });
svg.addEventListener('click', e => { stop(); point(e); });
svg.addEventListener('keydown', e => {
  const next = { ArrowRight: year + 1, ArrowUp: year + 1, ArrowLeft: year - 1, ArrowDown: year - 1, PageUp: year + 10, PageDown: year - 10, Home: 0, End: YEARS - 1 }[e.key];
  if (next === undefined) return;
  e.preventDefault(); stop(); choose(next);
});
let wide = innerWidth;
addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; drawFirms(); } });

/* Opening move: the slider climbs once from separate to shared. Any touch stops it. */
let timer;
const stop = () => clearInterval(timer);
$('share').addEventListener('pointerdown', stop);
drawPool();
if (still) { $('share').value = 30; drawPool(); }
else setTimeout(() => {
  if (picked || +$('share').value) return;
  timer = setInterval(() => { const s = $('share'); s.value = +s.value + 5; drawPool(); if (+s.value >= 30) stop(); }, 550);
}, 1800);

/* The licence */
const TESTS = [10, 20, 30, 50, 100, 200, 300, 500, 1000, 2000, 3000, 5000, 10000, 20000, 30000, 50000, 100000];
const ACTIONS = [
  ['Tag a support ticket', 1], ['Answer a customer', 25], ['Refund an order', 80], ['Offer a discount to a big account', 1000],
  ['Pay a supplier', 10000], ['Email every customer', 50000], ['Delete a production database', 1000000],
];
const rows = ACTIONS.map(([name, harm]) => {
  const row = make('div', {}, make('span', {}, name), make('span', {}, money(harm)), make('b'), make('small'));
  $('actions').append(row); return { harm, row };
});
$('actions').prepend(make('div', { className: 'head' }, make('span', {}, 'If this goes wrong'), make('span', {}, 'It costs about'), make('span', {}, 'So the agent should'), make('span')));
const place = harm => Math.max(0, Math.min(100, Math.log10(Math.max(1, harm)) / 6 * 100));
for (const [label, harm] of [['$1', 1], ['$100', 100], ['$10,000', 1e4], ['$1 million', 1e6]]) { const t = make('span', {}, label); t.style.left = `${place(harm)}%`; $('scale').append(t); }

function drawLicence() {
  const tests = TESTS[+$('tests').value], check = +$('check').value;
  const mistakes = +$('mistakes').value;
  const rate = worstRate(tests, mistakes), limit = allowedHarm(tests, mistakes, check);
  $('tests-out').textContent = count(tests); $('mistakes-out').textContent = mistakes; $('check-out').textContent = `$${check}`;
  $('verdict').replaceChildren(`It could still be failing ${rate > .4 ? `${Math.round(rate * 100)}% of the time` : `1 time in ${count(Math.floor(1 / rate))}`}. It has earned the right to act alone when a mistake costs `, make('strong', {}, `${money(limit)} or less`), '.');
  $('allowed').style.width = `${place(limit)}%`;
  const judge = harm => {
    if (harm <= limit) return ['Act alone', harm <= check ? 'A check would cost as much or more' : ''];
    return ['Ask first', `Needs ${count(testsNeeded(harm, check))} tests with no mistakes`];
  };
  for (const { harm, row } of rows) {
    const [call, why] = judge(harm);
    row.className = call === 'Act alone' ? 'alone' : 'ask';
    row.children[2].textContent = call; row.children[3].textContent = why;
  }
  const own = +$('own').value;
  if (!(own > 0)) $('own-out').textContent = 'Enter a cost above zero.';
  else { const [call, why] = judge(own); $('own-out').replaceChildren(make('strong', {}, call), why ? `. ${why}.` : '.'); }
}
for (const id of ['tests', 'mistakes', 'check', 'own']) $(id).addEventListener('input', drawLicence);
drawLicence();

$('guesses').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  for (const o of $('guesses').children) { o.setAttribute('aria-pressed', String(o === b)); o.classList.toggle('right', o.dataset.guess === '33'); }
  $('answer').textContent = `${b.dataset.guess === '33' ? 'Right.' : 'It’s 1 in 33.'} An agent that fails 3% of the time still has about a 1 in 20 chance of getting through 100 tasks clean. A perfect record says less than it seems to.`;
});
