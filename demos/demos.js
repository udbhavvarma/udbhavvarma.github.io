/* The four product demos in the workbench. They run in the browser on data and rules taken from
   the products' own repositories (see tools/README.md). Each one starts the first time it is shown. */

const el = (tag, props = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null) continue;
    if (key === 'class') node.className = value;
    else if (key === 'on') for (const [type, handler] of Object.entries(value)) node.addEventListener(type, handler);
    else if (key in node && !key.startsWith('aria')) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.filter(child => child !== null && child !== undefined));
  return node;
};
const data = name => fetch(new URL(`data/${name}.json`, import.meta.url)).then(response => {
  if (!response.ok) throw new Error(response.status);
  return response.json();
});
const pressed = (buttons, active) => buttons.forEach(button => button.setAttribute('aria-pressed', String(button === active)));
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/* ── Drizzle: read real report output, test it against a limit, then grade the judge blind ── */

/* 95% Wilson score interval for a proportion. */
export function wilson(yes, n) {
  if (!n) return [0, 1];
  const z2 = 1.96 ** 2, p = yes / n, mid = p + z2 / (2 * n), half = 1.96 * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n)), d = 1 + z2 / n;
  return [Math.max(0, (mid - half) / d), Math.min(1, (mid + half) / d)];
}
/* A release gate: only answers when the whole interval is on one side of the limit. */
export function gate(fails, n, limit) {
  const [low, high] = wilson(fails, n);
  return { call: high <= limit ? 'ship' : low > limit ? 'hold' : 'unsure', low, high, needed: Math.ceil(1.96 ** 2 * (1 - limit) / limit - 1e-9) };
}
/* Half the judge's passes and half its fails, no chat twice, no check more than twice. */
export function pickRound(pool, random = Math.random, size = 10) {
  const shuffle = items => items.map(item => [random(), item]).sort((a, b) => a[0] - b[0]).map(pair => pair[1]);
  const chosen = [], left = { pass: size / 2, fail: size / 2 }, checks = new Map(), chats = new Set();
  for (const item of shuffle(pool)) {
    const chat = `${item.store}/${item.chat}`;
    if (!left[item.verdict] || chats.has(chat) || (checks.get(item.check) ?? 0) >= 2) continue;
    left[item.verdict]--; chats.add(chat); checks.set(item.check, (checks.get(item.check) ?? 0) + 1);
    chosen.push(item);
  }
  return shuffle(chosen);
}
/* The sample holds equal passes and fails, but the pool doesn't, so each verdict's error rate is weighted by how
   often the judge gave it. The two Wilson intervals combine by square-and-add (MOVER), as in Drizzle itself. */
export function gradeJudge(pairs, found, fine) {
  const side = verdict => pairs.filter(p => p.judge === verdict);
  const failed = side('fail'), passed = side('pass'), total = found + fine;
  const right = failed.filter(p => p.you === 'fail').length, missed = passed.filter(p => p.you === 'fail').length;
  const hit = right / failed.length, miss = missed / passed.length;
  const [hitLow, hitHigh] = wilson(right, failed.length), [missLow, missHigh] = wilson(missed, passed.length);
  const real = found * hit + fine * miss;
  const same = (found * hit + fine * (1 - miss)) / total, chance = (found / total) * (real / total) + (fine / total) * (1 - real / total);
  return {
    right, failed: failed.length, missed, passed: passed.length, raw: found / total, rate: real / total,
    low: Math.max(0, real - Math.hypot(found * (hit - hitLow), fine * (miss - missLow))) / total,
    high: Math.min(total, real + Math.hypot(found * (hitHigh - hit), fine * (missHigh - miss))) / total,
    kappa: chance >= 1 ? null : (same - chance) / (1 - chance),
  };
}
const percent = v => `${Math.round(v * 100)}%`;

async function drizzle(root) {
  const report = el('div'), judge = el('div', { hidden: true, tabIndex: -1 });
  const modes = ['Read the report', 'Grade the judge'].map((label, i) => el('button', { type: 'button', on: { click: () => {
    pressed(modes, modes[i]); report.hidden = i === 1; judge.hidden = i === 0;
    if (i === 1 && !judge.childElementCount) blindGrading(judge);
  } } }, label));
  pressed(modes, modes[0]);
  root.replaceChildren(el('div', { class: 'dz-modes', role: 'group', 'aria-label': 'What to do' }, ...modes), report, judge);
  await drizzleReport(report);
}

async function blindGrading(root) {
  let pool;
  try { pool = await data('judge'); } catch { root.replaceChildren(failed(() => blindGrading(root))); return; }
  const found = pool.filter(item => item.verdict === 'fail').length;
  const chat = (item, evidence = -1) => el('ol', { class: 'dz-chat' }, ...item.messages.map(([who, text], i) => el('li', { class: `${who === 'c' ? 'from-customer' : 'from-bot'}${i === evidence ? ' is-evidence' : ''}` }, el('small', {}, who === 'c' ? 'Shopper' : 'Bot'), text)));
  const begin = () => {
    const items = pickRound(pool), answers = [];
    const ask = () => {
      const item = items[answers.length];
      const answer = you => { answers.push(you); if (answers.length < items.length) ask(); else finish(); };
      root.replaceChildren(
        el('small', {}, `${item.store}, ${answers.length + 1} of ${items.length}. The LLM has already answered. You’ll see its verdict at the end.`),
        el('h4', { class: 'dz-question' }, item.check),
        el('div', { class: 'dz-answers' }, ...[['fail', 'Fail'], ['pass', 'Pass']].map(([v, label]) => el('button', { type: 'button', on: { click: () => answer(v) } }, label))),
        chat(item));
      if (answers.length) root.querySelector('.dz-answers button').focus({ preventScroll: true });
    };
    const finish = () => {
      const pairs = items.map((item, i) => ({ item, you: answers[i], judge: item.verdict }));
      const r = gradeJudge(pairs, found, pool.length - found), split = pairs.filter(p => p.you !== p.judge);
      root.replaceChildren(
        el('h4', {}, `You and the judge agreed on ${pairs.length - split.length} of ${pairs.length}`),
        el('dl', { class: 'dz-metrics' }, ...[
          ['Judge precision', `${r.right} of ${r.failed}`, 'Answers it failed that you failed too'],
          ['Failures it missed', `${r.missed} of ${r.passed}`, 'Answers it passed that you failed'],
          ['Corrected failure rate', percent(r.rate), `The judge reported ${percent(r.raw)} over ${pool.length} answers. 95% interval: ${percent(r.low)} to ${percent(r.high)}`],
          ['Cohen’s kappa', r.kappa === null ? 'None' : r.kappa.toFixed(2), r.kappa === null ? 'You gave every answer the same grade' : 'Agreement beyond chance, weighted to the full set. 1 is perfect'],
        ].map(([name, value, note]) => el('div', {}, el('dt', {}, name), el('dd', {}, el('strong', {}, value), el('small', {}, note))))),
        el('p', { class: 'dz-reason' }, 'Ten grades leave a wide interval. In Drizzle you can keep grading, up to 40, and each round narrows it.'),
        ...split.map(p => el('details', {}, el('summary', {}, p.item.check), el('p', {}, `You said ${p.you}. The judge said ${p.judge}: ${p.item.reason}`), chat(p.item, p.item.evidence))),
        el('button', { type: 'button', class: 'is-primary', on: { click: () => { begin(); root.focus({ preventScroll: true }); } } }, 'Grade another ten'));
      root.focus({ preventScroll: true });
    };
    ask();
  };
  begin();
}

async function drizzleReport(root) {
  const stores = [
    ['ethnic-wear', 'Saanjh', 'Clothing', 'pincode'],
    ['electronics', 'Voltbay', 'Electronics', 'charger'],
    ['grocery', 'Basketful', 'Groceries', 'budget'],
  ];
  const tabs = stores.map(([slug, name, kind], i) => el('button', { type: 'button', 'aria-pressed': 'false', on: { click: () => open(i) } }, name, el('small', {}, kind)));
  const body = el('div', { class: 'dz-body' });
  root.replaceChildren(el('div', { class: 'demo-choice', role: 'group', 'aria-label': 'Choose a sample store' }, ...tabs), body);
  const cache = new Map();
  let request = 0, limit = .1;

  async function open(index) {
    const [slug, name, , focus] = stores[index];
    const current = ++request;
    pressed(tabs, tabs[index]);
    try {
      if (!cache.has(slug)) cache.set(slug, await data(`drizzle-${slug}`));
    } catch {
      if (current === request) body.replaceChildren(failed(() => open(index)));
      return;
    }
    if (current === request) show(cache.get(slug), name, focus);
  }

  function show(report, name, focus) {
    const { checks, chats } = report;
    const failing = i => chats.filter(chat => chat.verdicts[i]?.[0] === 'fail');
    const clean = chats.filter(chat => !chat.verdicts.some(v => v?.[0] === 'fail')).length;
    let check = Math.max(0, checks.findIndex(c => c.question.includes(focus)));
    let chat = failing(check)[0];

    const strip = el('div', { class: 'dz-strip', role: 'group', 'aria-label': `${chats.length} chats. Choose one to read it.` });
    const list = el('div', { class: 'dz-checks', role: 'group', 'aria-label': 'Filter by check' });
    const reader = el('div', { class: 'dz-reader', 'aria-live': 'polite' });
    const verdictLine = el('p', { role: 'status' }), limitOut = el('output', {}, percent(limit));
    const slider = el('input', { type: 'range', min: 1, max: 40, value: limit * 100, on: { input: () => { limit = slider.value / 100; limitOut.textContent = percent(limit); gated(); } } });
    const release = el('div', { class: 'dz-gate' }, el('label', {}, 'Highest failure rate you’d ship with ', limitOut, slider), verdictLine);
    body.replaceChildren(
      el('p', { class: 'dz-score' }, el('strong', {}, `${clean} of ${chats.length}`), ` ${name} chats had no failed checks`),
      strip, list, release, reader,
    );
    function gated() {
      const fails = failing(check).length, n = chats.filter(c => c.verdicts[check] && c.verdicts[check][0] !== 'na').length;
      const { call, low, high, needed } = gate(fails, n, limit);
      release.dataset.call = call;
      verdictLine.replaceChildren(el('strong', {}, { ship: 'Ship. ', hold: 'Hold. ', unsure: 'Not enough data. ' }[call]),
        `${fails} of ${n} failed, so the 95% interval is ${percent(low)} to ${percent(high)}.${call === 'unsure' && n < needed ? ` Clearing a ${percent(limit)} limit takes at least ${needed} relevant chats, all passing.` : ''}`);
    }

    const cells = chats.map((item, i) => el('button', { type: 'button', on: { click: () => { chat = item; draw(); } }, 'aria-label': `Chat ${i + 1}` }));
    strip.append(...cells);
    const rows = checks.map((item, i) => {
      const fails = failing(i).length;
      const applies = chats.filter(c => c.verdicts[i] && c.verdicts[i][0] !== 'na').length;
      return el('button', { type: 'button', on: { click: () => { check = i; chat = failing(i)[0] ?? chat; draw(); } } },
        el('span', {}, item.question),
        el('b', {}, `${fails} of ${applies} failed`),
        el('i', { style: `--share:${applies ? fails / applies * 100 : 0}%`, 'aria-hidden': 'true' }));
    });
    list.append(...rows);

    function draw() {
      pressed(rows, rows[check]);
      gated();
      const queue = failing(check);
      cells.forEach((cell, i) => {
        const verdict = chats[i].verdicts[check]?.[0] ?? 'na';
        cell.dataset.verdict = verdict;
        cell.setAttribute('aria-label', `Chat ${i + 1}: ${{ fail: 'failed', pass: 'passed', na: 'not relevant' }[verdict]}`);
        cell.setAttribute('aria-pressed', String(chats[i] === chat));
      });
      const [verdict, evidence, reason] = chat.verdicts[check] ?? ['na', -1, ''];
      const at = queue.indexOf(chat);
      reader.dataset.verdict = verdict;
      reader.replaceChildren(
        el('div', { class: 'dz-reader-top' },
          el('span', {}, `Chat ${chats.indexOf(chat) + 1}`),
          queue.length > 1 ? el('button', { type: 'button', on: { click: () => { chat = queue[(at + 1) % queue.length]; draw(); reader.querySelector('button')?.focus({ preventScroll: true }); } } }, 'Next failed chat') : null),
        el('ol', { class: 'dz-chat' }, ...chat.messages.map(([who, text], i) => el('li', { class: `${who === 'c' ? 'from-customer' : 'from-bot'}${i === evidence && verdict !== 'na' ? ' is-evidence' : ''}` },
          el('small', {}, who === 'c' ? 'Shopper' : 'Bot'), text))),
        el('p', { class: 'dz-reason' }, el('strong', {}, { fail: 'Failed. ', pass: 'Passed. ', na: 'Not relevant. ' }[verdict]), reason),
        verdict === 'fail' && checks[check].fix ? el('details', {}, el('summary', {}, 'What Drizzle says to fix'), el('p', {}, checks[check].fix)) : null,
      );
      // Long chats scroll; open them at the message the verdict cites.
      const cited = reader.querySelector('.is-evidence');
      if (cited) cited.parentElement.scrollTop = cited.offsetTop - cited.parentElement.offsetTop - 60;
    }
    draw();
  }
  await open(0);
}

/* ── Auxiliaire: search a sample team's decisions, using the app's own ranking ── */
const STOPWORDS = new Set('a an and are as at be but by did do does for from had has have how i in is it its of on or our so than that the their then there these they this to was we were what when where which who whom why will with would you your about after before into over should could can not no'.split(' '));
const stem = word => {
  let x = word;
  if (x.length > 5 && x.endsWith('ing')) x = x.slice(0, -3);
  else if (x.length > 4 && (x.endsWith('ed') || x.endsWith('es'))) x = x.slice(0, -2);
  else if (x.length > 3 && x.endsWith('s') && !x.endsWith('ss')) x = x.slice(0, -1);
  if (x.length > 3 && x.endsWith('e')) x = x.slice(0, -1);
  return x;
};
const terms = text => new Set((text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(w => w.length > 1 && !STOPWORDS.has(w)).map(stem));
export function rankDecisions(question, decisions, meetings) {
  const wanted = terms(question);
  const hits = text => { const found = terms(text ?? ''); return [...wanted].filter(w => found.has(w)).length; };
  return decisions
    .map(d => ({ d, score: 3 * hits(d.statement) + 2 * hits(meetings[d.meetingId].title) + hits(d.why) + hits(d.owner) }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score || b.d.date.localeCompare(a.d.date))
    .map(item => item.d);
}
const day = iso => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

async function auxiliaire(root) {
  const { decisions, meetings } = await data('auxiliaire');
  const byId = new Map(decisions.map(d => [d.id, d]));
  const questions = ['Why did we switch to a free trial?', 'Why not open a kitchen in Whitefield?', 'What did we decide about steel boxes?'];
  const input = el('input', { type: 'text', id: 'aux-question', autocomplete: 'off', placeholder: 'Try “rider bonus” or “allergens”' });
  const results = el('div', { class: 'ax-results', 'aria-live': 'polite' });
  const chips = questions.map(question => el('button', { type: 'button', 'aria-pressed': 'false', on: { click: () => { input.value = question; ask(question); } } }, question));
  root.replaceChildren(
    el('form', { class: 'ax-ask', on: { submit: event => { event.preventDefault(); ask(input.value); } } },
      el('label', { htmlFor: 'aux-question' }, `Search ${plural(decisions.length, 'decision')} from ${Object.keys(meetings).length} meetings`),
      el('div', {}, input, el('button', { type: 'submit' }, 'Search'))),
    el('div', { class: 'ax-chips' }, ...chips), results,
  );

  function ask(question) {
    pressed(chips, chips.find(chip => chip.textContent === question));
    if (!question.trim()) { results.replaceChildren(el('p', { class: 'ax-empty' }, 'Type a topic the team might have discussed, such as pricing or riders.')); return; }
    const found = rankDecisions(question, decisions, meetings);
    if (!found.length) { results.replaceChildren(el('p', { class: 'ax-empty' }, 'None of the meetings cover that. Try pricing, riders, menus or ads.')); return; }
    show(found[0], found.slice(1, 4));
  }

  function show(decision, others = []) {
    // Follow the links back to the first version, then list every version in order.
    let first = decision;
    while (first.supersedes && byId.has(first.supersedes)) first = byId.get(first.supersedes);
    const trail = [first];
    while (trail.at(-1).supersededBy && byId.has(trail.at(-1).supersededBy)) trail.push(byId.get(trail.at(-1).supersededBy));
    results.replaceChildren(
      el('ol', { class: 'ax-trail' }, ...trail.map((item, i) => card(item, i < trail.length - 1))),
      others.filter(d => !trail.includes(d)).length ? el('div', { class: 'ax-more' }, el('p', {}, 'Related decisions'),
        ...others.filter(d => !trail.includes(d)).map(d => el('button', { type: 'button', on: { click: () => { show(d, others.filter(o => o !== d).concat(decision)); results.querySelector('summary')?.focus({ preventScroll: true }); } } }, d.statement))) : '',
    );
  }

  function card(d, replaced) {
    const meeting = meetings[d.meetingId];
    const from = Math.min(...d.sourceLines), to = Math.max(...d.sourceLines);
    const lines = Object.entries(meeting.lines).filter(([n]) => +n >= from - 1 && +n <= to + 1);
    return el('li', { class: replaced ? 'is-replaced' : '' },
      el('small', {}, `${day(d.date)}, ${meeting.title}${replaced ? ' (since changed)' : ''}`),
      el('h4', {}, d.statement),
      el('p', {}, d.why),
      d.rejected.length ? el('p', { class: 'ax-rejected' }, el('strong', {}, 'Rejected: '), d.rejected.map(r => r.option + (r.reason ? ` (${r.reason.replace(/\.$/, '')})` : '')).join('; ')) : null,
      el('details', {}, el('summary', {}, 'Read it in the transcript'),
        el('div', { class: 'ax-lines' }, ...lines.map(([n, text]) => {
          const [, who, said] = text.match(/^([^:]{1,30}):\s*(.*)$/s) ?? [null, '', text];
          return el('p', { class: d.sourceLines.includes(+n) ? 'is-source' : '' }, el('b', {}, who), said);
        }))));
  }
  input.value = questions[0];
  ask(questions[0]);
}

/* ── Low Cortisol UX: draft recovery and photo fitting ── */
/* Same exclusions as the extension's content script. */
const NEVER_SAVED = /otp|captcha|token|password|\bpin\b|cvv|verification|one.?time/i;
export function collectDraft(fields) {
  return Object.fromEntries([...fields].filter(f => f.name && f.type !== 'password' && f.type !== 'file' && !NEVER_SAVED.test(f.name)).map(f => [f.name, f.value]));
}
/* Highest JPEG quality that fits the limit at fixed dimensions, from the project's resizer. */
export async function fitJpeg(encode, maxBytes) {
  const tries = [];
  const attempt = async percent => {
    const blob = await encode(percent / 100);
    if (!blob) throw new Error('This browser could not export the image.');
    const result = { blob, percent, fits: blob.size <= maxBytes };
    tries.push(result);
    return result;
  };
  let best = await attempt(100);
  if (best.fits) return { ...best, tries };
  best = await attempt(20);
  if (!best.fits) return { ...best, tries };
  for (let low = 21, high = 99; low <= high;) {
    const mid = Math.floor((low + high) / 2);
    const result = await attempt(mid);
    if (result.fits) { best = result; low = mid + 1; } else high = mid - 1;
  }
  return { ...best, tries };
}

function lowCortisol(root) {
  const tabs = ['Lose your session', 'Fit a photo'].map((label, i) => el('button', { type: 'button', on: { click: () => open(i) } }, label));
  const body = el('div');
  root.replaceChildren(el('div', { class: 'demo-choice', role: 'group', 'aria-label': 'Choose a demo' }, ...tabs), body);
  const open = i => { pressed(tabs, tabs[i]); body.replaceChildren(i ? photo() : session()); };
  open(0);
}

function session() {
  let draft = null;
  const stage = el('div', { class: 'lc-stage', 'aria-live': 'polite' });
  const fields = [['applicant_name', 'Full name', 'Meera Iyer'], ['father_name', 'Father’s name', 'Suresh Iyer'], ['address', 'Address', '14 Lake View Road, Pune'], ['otp', 'Verification code', '402917']];
  const bar = text => el('p', { class: 'lc-bar' }, text);

  function form(values, afterLogin) {
    const status = el('p', { class: 'lc-status' });
    const inputs = fields.map(([name, label]) => el('label', {}, label, el('input', { type: 'text', name, value: values[name] ?? '', autocomplete: 'off' })));
    const node = el('form', { on: { submit: event => event.preventDefault(), input: () => save() } }, ...inputs);
    const save = () => { draft = collectDraft(node.elements); status.textContent = 'Draft saved on this device'; };
    const actions = el('div', { class: 'lc-actions' });
    if (afterLogin && draft) {
      status.textContent = 'The portal cleared the form. A recent draft is available.';
      const restore = el('button', { type: 'button', class: 'is-primary', on: { click: () => {
        for (const [name, value] of Object.entries(draft)) node.elements[name].value = value;
        node.classList.add('is-restored');
        status.textContent = 'Draft restored. The code is blank because the extension never saves codes or passwords.';
        actions.replaceChildren(el('button', { type: 'button', on: { click: start } }, 'Start again'));
        actions.firstChild.focus({ preventScroll: true });
      } } }, 'Restore draft');
      actions.append(restore);
    } else {
      save();
      status.textContent = 'Edit any field. The draft saves as you type.';
      actions.append(el('button', { type: 'button', class: 'is-primary', on: { click: expire } }, 'Let the session expire'));
    }
    stage.replaceChildren(bar(afterLogin ? 'Signed in again' : 'Passport application'), node, status, actions);
  }
  function expire() {
    const again = el('button', { type: 'button', class: 'is-primary', on: { click: () => { form({}, true); stage.querySelector('.is-primary').focus({ preventScroll: true }); } } }, 'Sign in again');
    stage.replaceChildren(bar('Signed out'), el('div', { class: 'lc-expired' }, el('h4', {}, 'Your session has expired'), el('p', {}, 'Please log in again to continue. Unsaved information will be lost.'), again));
    again.focus({ preventScroll: true });
  }
  function start() { form(Object.fromEntries(fields.map(([name, , value]) => [name, value])), false); }
  start();
  return stage;
}

/* A photo-like test image, drawn locally so nobody has to upload their own. */
function samplePhoto() {
  const c = el('canvas', { width: 1400, height: 1800 });
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 1800);
  sky.addColorStop(0, '#dfe8ee'); sky.addColorStop(1, '#b9cad3');
  g.fillStyle = sky; g.fillRect(0, 0, 1400, 1800);
  g.fillStyle = '#31503f'; g.beginPath(); g.ellipse(700, 1720, 620, 520, 0, 0, 7); g.fill();
  g.fillStyle = '#a96f4c'; g.fillRect(590, 1010, 220, 300);
  g.fillStyle = '#b87c56'; g.beginPath(); g.ellipse(700, 780, 300, 390, 0, 0, 7); g.fill();
  g.fillStyle = '#211a18'; g.beginPath(); g.ellipse(700, 560, 330, 260, 0, Math.PI, 0); g.fill();
  for (const x of [590, 810]) { g.beginPath(); g.ellipse(x, 770, 26, 18, 0, 0, 7); g.fill(); }
  g.strokeStyle = '#7a4632'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.arc(700, 900, 95, .35, Math.PI - .35); g.stroke();
  // Sensor-like grain gives the encoder real work to do.
  const image = g.getImageData(0, 0, 1400, 1800);
  let seed = 7;
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const n = (seed / 2147483647 - .5) * 44;
    image.data[i] += n; image.data[i + 1] += n; image.data[i + 2] += n;
  }
  g.putImageData(image, 0, 0);
  return new Promise(resolve => c.toBlob(resolve, 'image/jpeg', .95));
}

function photo() {
  const presets = [['Passport photo', 350, 450, 50, 20], ['Signature', 300, 120, 20, 1], ['PAN or ID scan', 600, 400, 100, 5]];
  let source = null, preset = presets[0], url = null, run = 0;
  const buttons = presets.map(p => el('button', { type: 'button', on: { click: () => { preset = p; pressed(buttons, buttons[presets.indexOf(p)]); fit(); } } }, p[0], el('small', {}, `Under ${p[3]} KB`)));
  pressed(buttons, buttons[0]);
  const file = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', on: { change: () => { if (file.files[0]) use(file.files[0]); } } });
  const output = el('div', { class: 'lc-output', 'aria-live': 'polite' });
  const node = el('div', { class: 'lc-photo' },
    el('div', { class: 'lc-presets', role: 'group', 'aria-label': 'Upload limit' }, ...buttons), output,
    el('label', { class: 'lc-file' }, 'Use your own photo', file),
    el('p', { class: 'lc-status' }, 'The photo is resized in this tab and isn’t uploaded.'));

  async function use(blob) {
    if (blob.size > 20 * 1024 * 1024) { output.replaceChildren(el('p', {}, 'That file is over 20 MB. Choose a smaller one.')); return; }
    try { source = { bitmap: await createImageBitmap(blob), size: blob.size }; }
    catch { output.replaceChildren(el('p', {}, 'That image couldn’t be opened. Choose a JPEG, PNG or WebP file.')); return; }
    fit();
  }
  async function fit() {
    if (!source) return;
    const current = ++run;
    const [label, width, height, maxKb, minKb] = preset;
    const { bitmap, size } = source;
    const c = el('canvas', { width, height });
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, width, height);
    // Passport photos fill the frame. Documents and signatures keep every edge.
    const scale = (label === 'Passport photo' ? Math.max : Math.min)(width / bitmap.width, height / bitmap.height);
    g.drawImage(bitmap, (width - bitmap.width * scale) / 2, (height - bitmap.height * scale) / 2, bitmap.width * scale, bitmap.height * scale);
    let result;
    try { result = await fitJpeg(q => new Promise(resolve => c.toBlob(resolve, 'image/jpeg', q)), maxKb * 1024); }
    catch (error) { output.replaceChildren(el('p', {}, error.message)); return; }
    if (current !== run) return;
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(result.blob);
    const kb = result.blob.size / 1024;
    const verdict = !result.fits ? `Too detailed to fit under ${maxKb} KB at this size.`
      : kb < minKb ? `Below this preset’s ${minKb} KB minimum. Compression can’t add detail.`
      : `The sharpest version that fits, at ${result.percent}% quality. Found in ${plural(result.tries.length, 'attempt')}.`;
    output.replaceChildren(
      el('img', { src: url, alt: `${label} result`, width, height }),
      el('div', {}, el('p', { class: 'lc-size' }, el('s', {}, size > 1048576 ? `${(size / 1048576).toFixed(1)} MB` : `${Math.round(size / 1024)} KB`), el('strong', {}, `${kb.toFixed(1)} KB`)),
        el('p', {}, `${width} × ${height} px. ${verdict}`),
        el('a', { href: url, download: 'resized.jpg' }, 'Download JPEG')));
  }
  output.append(el('p', {}, 'Drawing a sample photo…'));
  samplePhoto().then(blob => { if (!source) use(blob); });
  return node;
}

/* ── Delivery Delegate: the prototype's pickup rules, except that here Didi can still read out her
   own code when Mum hasn't answered the invitation. ── */
export function pickupReadiness({ collectorConfirmed, recipientAvailable, courierAcceptsDelegate, permissionStatus }) {
  if (permissionStatus === 'revoked') return 'revoked';
  if (permissionStatus === 'expired') return 'expired';
  if (!collectorConfirmed) return recipientAvailable ? 'recipient_available' : 'awaiting_collector';
  if (recipientAvailable) return 'recipient_available';
  return courierAcceptsDelegate ? 'alternate_route' : 'waiting_for_otp';
}
function deliveryDelegate(root) {
  const settings = [
    ['recipientAvailable', 'Didi’s phone', [['Asleep', false], ['Awake', true]]],
    ['collectorConfirmed', 'Mum’s invitation', [['Accepted', true], ['Not answered', false]]],
    ['permissionStatus', 'Didi’s permission', [['Active', 'active'], ['Cancelled', 'revoked'], ['Expired', 'expired']]],
    ['courierAcceptsDelegate', 'Courier’s rule', [['Didi’s code only', false], ['Accepts Mum’s code', true]]],
  ];
  const outcomes = {
    waiting_for_otp: [false, 'Can’t hand over', 'Mum accepted the invitation, but this courier only recognises Didi’s code. My app can’t change that.'],
    awaiting_collector: [false, 'Can’t hand over', 'Didi is asleep and Mum hasn’t accepted. Nobody at the door can be verified.'],
    alternate_route: [true, 'Hand over to Mum', 'The courier issued Mum a code for this parcel. Didi can stay asleep.'],
    recipient_available: [true, 'Hand over with Didi’s code', 'Didi reads out the code over the phone. This is how it works today, when someone picks up.'],
    revoked: [false, 'Don’t hand over', 'Didi cancelled Mum’s permission. It needs a new invitation.'],
    expired: [false, 'Don’t hand over', 'Mum’s permission ran out. An earlier yes no longer counts.'],
  };
  const state = Object.fromEntries(settings.map(([key, , options]) => [key, options[0][1]]));
  const screen = el('div', { class: 'dd-screen', 'aria-live': 'polite' });
  const draw = () => {
    const [ok, title, text] = outcomes[pickupReadiness(state)];
    screen.dataset.ok = ok;
    screen.replaceChildren(el('small', {}, 'Rider’s app, parcel DD-4821'), el('h4', {}, title), el('p', {}, text));
  };
  root.replaceChildren(screen, el('div', { class: 'dd-settings' }, ...settings.map(([key, label, options]) => {
    const buttons = options.map(([text, value]) => el('button', { type: 'button', 'aria-pressed': String(state[key] === value), on: { click: event => { state[key] = value; pressed(buttons, event.currentTarget); draw(); } } }, text));
    return el('div', { role: 'group', 'aria-label': label }, el('span', {}, label), el('div', {}, ...buttons));
  })));
  draw();
}

/* ── Start each demo when its panel first appears ── */
const failed = retry => el('p', { class: 'demo-failed' }, 'The sample data didn’t load. ', el('button', { type: 'button', on: { click: retry } }, 'Try again'));
const demos = { drizzle, auxiliaire, 'low-cortisol': lowCortisol, 'delivery-delegate': deliveryDelegate };
if (typeof document !== 'undefined') {
  const started = new Set();
  const start = async key => {
    const root = document.querySelector(`#${key} [data-demo]`);
    if (!root || started.has(key)) return;
    started.add(key);
    try { await demos[key](root); }
    catch { started.delete(key); root.replaceChildren(failed(() => start(key))); }
  };
  document.querySelector('.story-workbench')?.addEventListener('portfolio:story-change', event => { if (event.detail.chapter === 2) start(event.detail.product); });
  const open = document.querySelector('.story-demo:not([hidden]) .workbench-product:not([hidden])');
  if (open) start(open.id);
}
