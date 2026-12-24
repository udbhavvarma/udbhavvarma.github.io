const ROUNDS = 8;

/* Agreement above what two graders would reach by chance. null when chance alone explains everything. */
export function kappa(pairs) {
  const n = pairs.length;
  const share = (who, v) => pairs.filter(p => p[who] === v).length / n;
  const observed = pairs.filter(p => p.you === p.judge).length / n;
  const chance = ['pass', 'fail'].reduce((sum, v) => sum + share('you', v) * share('judge', v), 0);
  return chance === 1 ? null : (observed - chance) / (1 - chance);
}

/* Half the judge's passes and half its fails, no chat twice, no check more than twice. */
export function pickRound(pool, random = Math.random, size = ROUNDS) {
  const shuffled = pool.map(item => [random(), item]).sort((a, b) => a[0] - b[0]).map(pair => pair[1]);
  const chosen = [], left = { pass: size / 2, fail: size / 2 }, checks = new Map(), chats = new Set();
  for (const item of shuffled) {
    const chat = `${item.store}/${item.chat}`;
    if (!left[item.verdict] || chats.has(chat) || (checks.get(item.check) ?? 0) >= 2) continue;
    left[item.verdict]--; chats.add(chat); checks.set(item.check, (checks.get(item.check) ?? 0) + 1);
    chosen.push(item);
  }
  return chosen.map(item => [random(), item]).sort((a, b) => a[0] - b[0]).map(pair => pair[1]);
}

const el = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};
const button = (text, className, onClick) => { const b = el('button', className, text); b.type = 'button'; b.addEventListener('click', onClick); return b; };
const word = verdict => verdict === 'pass' ? 'Pass' : 'Fail';
const transcript = (item, evidence = -1) => el('ol', 'chat', ...item.messages.map(([who, text], i) => {
  const li = el('li', `${who === 'c' ? 'shopper' : 'bot'}${i === evidence ? ' is-evidence' : ''}`, el('small', '', who === 'c' ? 'Shopper' : 'Bot'), text);
  return li;
}));

function startApp() {
  const intro = document.getElementById('intro'), round = document.getElementById('round'), result = document.getElementById('result'), start = document.getElementById('start');
  let pool, items, answers;

  function begin() {
    items = pickRound(pool); answers = [];
    intro.hidden = true; result.hidden = true; round.hidden = false;
    ask();
  }
  function ask() {
    const item = items[answers.length];
    const progress = el('div', 'progress');
    progress.setAttribute('role', 'img');
    progress.setAttribute('aria-label', `Chat ${answers.length + 1} of ${items.length}`);
    progress.append(...items.map((_, i) => el('i', i < answers.length ? 'done' : i === answers.length ? 'now' : '')));
    const buttons = el('div', 'verdicts', button('Fail', 'fail', () => answer('fail')), button('Pass', 'pass', () => answer('pass')));
    round.replaceChildren(progress, el('div', 'question', el('p', '', `${item.store}, chat ${answers.length + 1} of ${items.length}`), el('h2', '', item.check), buttons,
      el('p', 'hint', 'Or press F or P')), transcript(item));
    round.focus({ preventScroll: true });
    scrollTo({ top: 0 });
  }
  function answer(you) {
    answers.push(you);
    if (answers.length < items.length) ask(); else finish();
  }
  function finish() {
    const pairs = items.map((item, i) => ({ item, you: answers[i], judge: item.verdict }));
    const agreed = pairs.filter(p => p.you === p.judge);
    const harsher = pairs.filter(p => p.you === 'pass' && p.judge === 'fail');
    const softer = pairs.filter(p => p.you === 'fail' && p.judge === 'pass');
    const k = kappa(pairs);
    const reading = !harsher.length && !softer.length ? 'You and the judge drew the line in the same place. Try it on chats where a wrong grade would cost you money.'
      : harsher.length > softer.length ? 'The judge was stricter than you. In production it would flag replies you’re happy with, and your team would learn to ignore it. I’d rewrite the check before touching the bot.'
      : softer.length > harsher.length ? 'The judge let through replies you’d have failed. That’s the expensive kind of mistake, because the score looks healthy. I’d add your examples to its instructions.'
      : 'You split both ways, so the check itself is probably unclear. I’d write down what counts as a failure, then grade again.';
    round.hidden = true; result.hidden = false;
    const board = el('div', 'board', ...pairs.map((p, i) => {
      const cell = el('div', p.you === p.judge ? 'same' : 'differs', el('b', '', String(i + 1)), el('span', '', `You: ${word(p.you)}`), el('span', '', `Judge: ${word(p.judge)}`));
      return cell;
    }));
    const split = [...harsher, ...softer];
    result.replaceChildren(
      el('h1', '', `You agreed on ${agreed.length} of ${items.length}`),
      el('p', 'reading', reading), board,
      el('p', 'kappa', k === null ? 'You gave every chat the same grade, so there’s no way to tell agreement from luck.'
        : `Two people guessing would often agree too. Allowing for luck, your agreement scores ${k.toFixed(2)}, where 1 is perfect and 0 is chance. Eight chats is enough to spot a problem, but I’d want at least 50 before trusting the number.`),
      ...(split.length ? [el('h2', '', 'Where you disagreed'), ...split.map(p => {
        const quote = el('details', 'split', el('summary', '', el('strong', '', p.item.check), el('span', '', `You said ${p.you}. The judge said ${p.judge}: ${p.item.reason}`)), transcript(p.item, p.item.evidence));
        return quote;
      })] : []),
      el('div', 'after', button('Grade eight more', 'primary', begin), Object.assign(el('a', '', 'See how Drizzle uses these checks'), { href: '/#drizzle' })),
    );
    result.focus({ preventScroll: true });
    scrollTo({ top: 0 });
  }
  document.addEventListener('keydown', event => {
    if (round.hidden || event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    const verdict = { p: 'pass', f: 'fail' }[event.key.toLowerCase()];
    if (verdict) { event.preventDefault(); answer(verdict); }
  });
  start.addEventListener('click', begin);
  fetch('../demos/data/judge.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(data => { pool = data; start.disabled = false; start.textContent = 'Start grading'; })
    .catch(() => { start.textContent = 'The chats didn’t load. Refresh to try again.'; });
}
if (typeof document !== 'undefined') startApp();
