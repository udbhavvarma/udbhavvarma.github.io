import { decide, guessColumns, median, parseTable, parseXlsx, shuffle, toCsv } from './core.js';
import { SAMPLE, SAMPLE_RULE } from './sample.js';

const $ = id => document.getElementById(id);
const make = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
const KEY = 'good-enough', KEEP = 500;
let table = null, job = null, shownAt = 0, demo = false, stored = true;

const show = id => { for (const s of ['start', 'setup', 'check', 'report']) $(s).hidden = s !== id; $('restart').hidden = id === 'start'; $('how').hidden = id === 'setup' || id === 'check'; scrollTo(0, 0); };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(job)); stored = true; } catch { stored = false; } };
const forget = () => { try { localStorage.removeItem(KEY); } catch { /* storage is off, so nothing was kept */ } };
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

/* 1. Bring a file */
const problem = text => { $('load-error').textContent = text; };
function load(rows, isSample = false) {
  if (rows.length < 2) return problem('I need at least two rows: the column names and one result.');
  if (rows[0].length < 2) return problem('I found only one column. I need what the AI was given and what it produced.');
  problem(''); table = rows; demo = isSample;
  $('header').checked = true; $('rule').value = isSample ? SAMPLE_RULE : '';
  columns(); show('setup'); $('setup-title').focus();
}
async function open(file) {
  if (!file) return;
  if (file.size > 25e6) return problem('That file is over 25 MB. Try a smaller export.');
  try {
    if (/\.xls$/i.test(file.name)) return problem('That’s the older Excel format. Save it as .xlsx or .csv and try again.');
    load(/\.xlsx$/i.test(file.name) ? await parseXlsx(await file.arrayBuffer()) : parseTable(await file.text()));
  } catch (error) { console.error(error); problem('I couldn’t read that file. Save it as CSV and try again.'); }
}
$('file').addEventListener('change', e => { open(e.target.files[0]); e.target.value = ''; });
for (const type of ['dragover', 'dragleave', 'drop']) $('drop').addEventListener(type, e => { e.preventDefault(); $('drop').classList.toggle('over', type === 'dragover'); if (type === 'drop') open(e.dataTransfer.files[0]); });
$('paste').addEventListener('paste', () => setTimeout(() => { load(parseTable($('paste').value)); if (table) $('paste').value = ''; }));
$('paste').addEventListener('change', () => { if ($('paste').value.trim()) load(parseTable($('paste').value)); });
$('sample').addEventListener('click', () => load(SAMPLE, true));

/* 2. Say what is what */
const headers = () => $('header').checked ? table[0].map((h, i) => h || `Column ${i + 1}`) : table[0].map((_, i) => `Column ${i + 1}`);
const body = () => $('header').checked ? table.slice(1) : table;
function columns() {
  const h = headers(), guess = guessColumns(h), options = () => h.map((name, i) => make('option', { value: i }, name));
  $('output').replaceChildren(...options()); $('output').value = guess.output;
  $('input').replaceChildren(make('option', { value: 'all' }, 'Every other column'), ...options());
  $('group').replaceChildren(make('option', { value: '' }, 'Nothing'), ...options()); $('group').value = guess.group < 0 ? '' : guess.group;
  preview();
}
const usable = () => body().filter(r => r[+$('output').value]);
const givenFields = (h, row, input, output) => input === 'all' ? h.map((name, i) => [name, row[i], i]).filter(([, v, i]) => i !== output && v).map(([a, b]) => [a, b]) : [[h[+input], row[+input]]];
function preview() {
  const rows = usable(), out = +$('output').value, row = rows[0];
  const blank = body().length - rows.length;
  $('found').textContent = `${demo ? 'This inbox is made up. ' : ''}I found ${plural(rows.length, 'result')}${blank ? ` and skipped ${plural(blank, 'row')} where the AI’s column is empty` : ''}.`;
  $('target').max = Math.min(KEEP, rows.length); $('target').value = Math.min(100, rows.length);
  $('preview').replaceChildren(...(row ? [make('h3', {}, 'Your first row will look like this'), fieldList(givenFields(headers(), row, $('input').value, out)), make('p', { className: 'result', dir: 'auto' }, row[out])] : []));
}
const fieldList = fields => make('dl', {}, ...fields.map(([k, v]) => make('div', {}, make('dt', {}, k), make('dd', { dir: 'auto' }, v || 'Empty'))));
$('header').addEventListener('change', columns);
for (const id of ['output', 'input', 'group']) $(id).addEventListener('change', preview);
$('setup-form').addEventListener('submit', e => {
  e.preventDefault();
  const rows = usable(); if (!rows.length) return;
  const input = $('input').value, output = +$('output').value, h = headers();
  job = {
    demo, headers: h, input, output, group: $('group').value === '' ? null : +$('group').value, rule: $('rule').value.trim(),
    total: rows.length, target: Math.min(+$('target').value, rows.length, KEEP), rows: shuffle(rows).slice(0, KEEP), answers: [],
    costs: { currency: '$', mistake: 20, hourly: 25, seconds: null, volume: 1000 },
  };
  save(); showItem();
});

/* 3. Check, one at a time */
function showItem() {
  const n = job.answers.length, row = job.rows[n];
  if (!row || n >= job.target) return report();
  show('check');
  $('count').textContent = `${n + 1} of ${job.target}`;
  $('bar').style.width = `${n / job.target * 100}%`;
  $('undo').disabled = !n; $('finish').disabled = !n;
  $('ruleline').hidden = !job.rule; $('ruleline').textContent = `Right means: ${job.rule}`;
  $('given').replaceChildren(fieldList(givenFields(job.headers, row, job.input, job.output)));
  $('made').textContent = row[job.output];
  $('why').hidden = true; $('verdicts').hidden = false;
  shownAt = performance.now(); $('count').focus({ preventScroll: true });
}
let pendingTime = 0;
const taken = () => Math.round((performance.now() - shownAt) / 100) / 10;
function answer(ok, reason = '', time = taken()) { job.answers.push({ ok, reason, time }); save(); showItem(); }
function askWhy() {
  pendingTime = taken();
  $('verdicts').hidden = true; $('why').hidden = false; $('reason').value = '';
  const seen = [...new Set(job.answers.map(a => a.reason).filter(Boolean))].slice(-6);
  $('chips').replaceChildren(...seen.map(r => { const b = make('button', { type: 'button' }, r); b.addEventListener('click', () => answer(false, r, pendingTime)); return b; }));
  $('reason').focus();
}
const undo = () => { if (!$('why').hidden) { $('why').hidden = true; $('verdicts').hidden = false; $('count').focus({ preventScroll: true }); return; } if (job.answers.length) { job.answers.pop(); save(); showItem(); } };
$('right').addEventListener('click', () => answer(true)); $('wrong').addEventListener('click', askWhy);
$('why').addEventListener('submit', e => { e.preventDefault(); answer(false, $('reason').value.trim(), pendingTime); });
$('undo').addEventListener('click', undo); $('finish').addEventListener('click', report);
addEventListener('keydown', e => {
  if ($('check').hidden || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.key === 'Escape' && !$('why').hidden) return undo();
  if (e.target.matches('input, textarea, select') || !$('why').hidden) return;
  const act = { r: () => answer(true), w: askWhy, u: undo }[e.key.toLowerCase()];
  if (act) { e.preventDefault(); act(); }
});

/* 4. The answer */
const percent = p => p > 0 && p < .01 ? `${(p * 100).toFixed(1)}%` : `${Math.round(p * 100)}%`;
const cash = n => job.costs.currency + (n >= 100 ? Math.round(n) : +n.toFixed(2)).toLocaleString();
const TITLES = { run: 'It can run on its own', check: 'Keep someone checking it', unsure: 'Too early to say' };
function tally(key) {
  const map = new Map();
  job.answers.forEach((a, i) => { const k = key(a, job.rows[i]); if (!k) return; const t = map.get(k) ?? { checked: 0, wrong: 0 }; t.checked++; if (!a.ok) t.wrong++; map.set(k, t); });
  return [...map].sort((a, b) => b[1].wrong - a[1].wrong || b[1].checked - a[1].checked);
}
function result() {
  const c = job.costs, checked = job.answers.length, wrong = job.answers.filter(a => !a.ok).length;
  const checkCost = c.hourly * c.seconds / 3600;
  return { checked, wrong, checkCost, ...decide({ checked, wrong, mistakeCost: c.mistake, checkCost }) };
}
function because(r) {
  const found = `You checked ${r.checked} and found ${r.wrong ? plural(r.wrong, 'mistake') : 'no mistakes'}. The real mistake rate is probably between ${percent(r.low)} and ${percent(r.high)}. `;
  const limit = percent(r.limit);
  if (r.call === 'run') return `${found}Checking everything only pays off above ${limit}.`;
  if (r.call === 'check') return `${found}To run alone, it would have to stay under ${limit}.`;
  return `${found}It can run alone if that’s under ${limit}, and your checks can’t settle it yet. ${r.more ? `If mistakes keep turning up at this rate, about ${r.more.toLocaleString()} more checks should.` : 'It’s so close to the limit that checking more may not help. Lower the cost of a mistake, or keep someone checking.'}`;
}
function report() {
  if (!job.answers.length) return;
  const c = job.costs;
  if (c.seconds === null || !c.edited) c.seconds = Math.max(1, Math.round(median(job.answers.map(a => a.time))));
  for (const [id, key] of [['currency', 'currency'], ['mistake-cost', 'mistake'], ['hourly', 'hourly'], ['seconds', 'seconds'], ['volume', 'volume']]) $(id).value = c[key];
  $('timed').textContent = c.edited ? '' : 'Timed while you checked.';
  $('did').textContent = stored ? '' : 'This browser didn’t save your progress. Download the results before you leave.';
  show('report'); drawAnswer(); drawPatterns(); $('call').focus({ preventScroll: true });
}
function drawAnswer() {
  const r = result(), c = job.costs;
  $('call').textContent = TITLES[r.call]; $('report').dataset.call = r.call;
  $('because').textContent = because(r);
  $('basis').textContent = `Your limit assumes that a mistake costs ${cash(c.mistake)} and a check takes ${plural(c.seconds, 'second')}. Set your own costs below.`;
  const end = Math.min(1, Math.max(.05, Math.max(r.high, Math.min(r.limit, r.high * 3)) * 1.15)), at = p => `${Math.min(100, p / end * 100)}%`;
  $('span').style.left = at(r.low); $('span').style.width = `${(r.high - r.low) / end * 100}%`;
  $('dot').style.left = at(r.rate); $('limit').style.left = at(r.limit); $('limit').hidden = r.limit > end;
  $('meter-end').textContent = `${percent(end)} mistakes`;
  $('meter').setAttribute('aria-label', `Mistake rate between ${percent(r.low)} and ${percent(r.high)}. Limit for running alone: ${percent(r.limit)}.`);
  $('meter-key').textContent = `The dot is what you found, and the band is the likely range. ${r.limit > end ? `Your limit is ${percent(r.limit)}, off the right of this scale.` : `The line at ${percent(r.limit)} is your limit.`}`;
  const v = c.volume, hours = v * c.seconds / 3600, cost = p => cash(p * v * c.mistake);
  $('bill').replaceChildren(
    make('div', {}, make('dt', {}, 'Let it run alone'), make('dd', {}, `${cost(r.low)} to ${cost(r.high)} a month`), make('dd', { className: 'small' }, `About ${plural(Math.round(r.rate * v), 'mistake')} get through at the rate you found`)),
    make('div', {}, make('dt', {}, 'Check every one'), make('dd', {}, `${cash(v * r.checkCost)} a month`), make('dd', { className: 'small' }, `${hours < 1 ? 'Under an hour' : `About ${plural(Math.round(hours), 'hour')}`} of someone’s time`)),
  );
  const left = job.rows.length - r.checked;
  $('more').hidden = !left;
  $('more').textContent = r.checked < job.target ? `Finish the other ${job.target - r.checked}` : `Check ${Math.min(left, r.more ?? 50, 100)} more`;
}
function drawPatterns() {
  const table2 = (title, first, list, showRate) => make('div', {}, make('h2', {}, title), make('table', {}, make('thead', {}, make('tr', {}, ...[first, ...(showRate ? ['Checked'] : []), 'Wrong'].map(t => make('th', { scope: 'col' }, t)))), make('tbody', {}, ...list.map(([k, t]) => make('tr', {}, make('th', { scope: 'row' }, k), ...(showRate ? [make('td', {}, String(t.checked))] : []), make('td', {}, String(t.wrong)))))));
  const parts = [], wrong = job.answers.filter(a => !a.ok).length;
  if (job.group !== null) {
    const groups = tally((_, row) => row[job.group] || 'Empty');
    const part = table2(`Results by ${job.headers[job.group]}`, job.headers[job.group], groups.slice(0, 12), true);
    const [name, top] = groups[0];
    if (groups.length > 1 && top.wrong >= 3 && top.wrong / wrong >= .5 && top.wrong / wrong > 1.5 * top.checked / job.answers.length) part.querySelector('h2').after(make('p', {}, `${name} had ${top.wrong} of the ${wrong} mistakes, from ${top.checked} of the ${job.answers.length} checks. You could keep a person on ${name} and test the rest again separately.`));
    parts.push(part);
  }
  const reasons = tally(a => a.ok ? '' : a.reason || 'No reason given');
  if (reasons.length) parts.push(table2('What went wrong', 'Reason', reasons, false));
  $('patterns').replaceChildren(...parts);
  const misses = job.answers.map((a, i) => [a, job.rows[i]]).filter(([a]) => !a.ok);
  $('misses').replaceChildren(...(misses.length ? [make('h2', {}, 'The ones it got wrong'), ...misses.map(([a, row]) => make('article', {}, fieldList(givenFields(job.headers, row, job.input, job.output)), make('p', { className: 'result', dir: 'auto' }, row[job.output]), ...(a.reason ? [make('p', { className: 'small' }, a.reason)] : [])))] : []));
}
for (const [id, key] of [['currency', 'currency'], ['mistake-cost', 'mistake'], ['hourly', 'hourly'], ['seconds', 'seconds'], ['volume', 'volume']]) $(id).addEventListener('input', e => {
  if (key !== 'currency' && !(+e.target.value > 0)) { $('cost-error').textContent = 'Enter a number above zero.'; return; }
  $('cost-error').textContent = '';
  job.costs[key] = key === 'currency' ? e.target.value : +e.target.value;
  if (key === 'seconds') { job.costs.edited = true; $('timed').textContent = ''; }
  save(); drawAnswer();
});
$('more').addEventListener('click', () => {
  const n = job.answers.length;
  if (n >= job.target) job.target = Math.min(job.rows.length, n + Math.min(result().more ?? 50, 100));
  save(); showItem();
});
$('copy').addEventListener('click', async () => {
  const r = result(), c = job.costs, v = c.volume, reasons = tally(a => a.ok ? '' : a.reason).slice(0, 3);
  const text = [`${TITLES[r.call]}${job.demo ? ' (made-up sample data)' : ''}`, '', because(r), ...(job.rule ? ['', `What counted as right: ${job.rule}`] : []), '',
    `At ${v.toLocaleString()} a month, mistakes would cost ${cash(r.low * v * c.mistake)} to ${cash(r.high * v * c.mistake)}. Checking every one would cost ${cash(v * r.checkCost)}.`,
    `This assumes a mistake costs ${cash(c.mistake)} and a check takes ${c.seconds} seconds at ${cash(c.hourly)} an hour.`,
    ...(reasons.length ? ['', 'Most common problems:', ...reasons.map(([k, t]) => `- ${k} (${t.wrong})`)] : [])].join('\n');
  try { await navigator.clipboard.writeText(text); $('did').textContent = 'Copied'; } catch { $('did').textContent = 'Your browser blocked copying. Use Print instead.'; }
});
$('download').addEventListener('click', () => {
  const rows = [[...job.headers, 'Checked as', 'What went wrong'], ...job.answers.map((a, i) => [...job.rows[i], a.ok ? 'Right' : 'Wrong', a.reason])];
  const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv' }));
  make('a', { href: url, download: 'ai-check-results.csv' }).click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  $('did').textContent = 'Downloaded';
});
$('print').addEventListener('click', () => print());

/* Pick up where they left off */
function offer() {
  try { job = JSON.parse(localStorage.getItem(KEY)); } catch { job = null; }
  const ok = Array.isArray(job?.rows) && Array.isArray(job?.answers);
  $('resume').hidden = !ok; if (!ok) { job = null; return; }
  $('resume-line').textContent = `You have an unfinished check saved in this browser: ${job.answers.length} of ${job.target} done.`;
  if (job.answers.length >= job.target) $('resume-line').textContent = `Your last check is saved in this browser: ${plural(job.answers.length, 'row')} checked.`;
}
$('resume-go').addEventListener('click', showItem);
$('resume-drop').addEventListener('click', () => { forget(); job = null; $('resume').hidden = true; $('file').focus(); });
$('restart').addEventListener('click', () => { table = null; show('start'); offer(); });
offer();
