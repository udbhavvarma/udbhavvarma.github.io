import { loadModel, candidates, sample } from './model.js';

const $ = id => document.getElementById(id);
const page = $('page'), choices = $('choices'), status = $('status'), write = $('write'), heat = $('heat');
const label = ch => ch === '\n' ? 'new line' : ch === ' ' ? 'space' : ch;
const percent = p => p >= .995 ? '99%+' : p < .01 ? 'under 1%' : `${Math.round(p * 100)}%`;
const nextFrame = () => new Promise(resolve => document.hidden ? setTimeout(resolve, 16) : requestAnimationFrame(resolve));

let model;
let letters = [];        // {id, ranked} per character; ranked is null for the prompt
let run = 0;             // bumping this stops whatever is writing
let picked = -1;

const describeHeat = () => {
  const t = Number(heat.value);
  $('heat-note').textContent = t === 0 ? 'Always the safest letter' : t < .6 ? 'Careful' : t < 1 ? 'Balanced' : 'Reckless';
};
heat.addEventListener('input', describeHeat);
describeHeat();

function letterNode({ id, ranked }, index) {
  const ch = model.vocab[id];
  if (!ranked) {
    const span = document.createElement('span');
    span.className = 'given'; span.textContent = ch;
    return span;
  }
  const button = document.createElement('button');
  const p = ranked.find(c => c.id === id).p;
  button.type = 'button';
  button.textContent = ch === '\n' ? '↵' : ch;
  if (ch === '\n') button.className = 'break';
  button.style.setProperty('--sure', (.42 + .58 * Math.sqrt(p)).toFixed(2));
  button.setAttribute('aria-label', `${label(ch)}, ${percent(p)}`);
  button.dataset.index = index;
  button.tabIndex = -1;
  return button;
}

/* One tab stop for the text; arrow keys move between letters. */
const selectable = () => [...page.querySelectorAll('button')];
page.addEventListener('keydown', event => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (!step) return;
  const all = selectable(), at = all.indexOf(document.activeElement);
  if (at < 0) return;
  event.preventDefault();
  all[Math.min(all.length - 1, Math.max(0, at + step))].focus();
});
page.addEventListener('focusin', event => {
  selectable().forEach(b => { b.tabIndex = b === event.target ? 0 : -1; });
});
page.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) inspect(Number(button.dataset.index));
});

function inspect(index, focus = false) {
  run++;
  finish();
  picked = index;
  const { id, ranked } = letters[index];
  selectable().forEach(b => b.classList.toggle('is-picked', Number(b.dataset.index) === index));
  const heading = document.createElement('h2');
  heading.textContent = 'The model also considered';
  const list = document.createElement('div');
  list.className = 'choice-list';
  const top = ranked.slice(0, 6);
  if (!top.some(c => c.id === id)) top[5] = ranked.find(c => c.id === id);
  for (const option of top) {
    const button = document.createElement('button');
    button.type = 'button';
    button.style.setProperty('--p', option.p);
    const name = document.createElement('b'), value = document.createElement('span');
    name.textContent = label(model.vocab[option.id]);
    value.textContent = option.id === id ? `${percent(option.p)}, chosen` : percent(option.p);
    if (option.id === id) button.className = 'is-chosen';
    button.append(name, value);
    button.addEventListener('click', () => fork(index, option.id));
    list.append(button);
  }
  const help = document.createElement('p');
  help.textContent = 'Pick one and the model rewrites everything after it.';
  choices.replaceChildren(heading, list, help);
  if (focus) list.querySelector('button').focus({ preventScroll: true });
}

function fork(index, id) {
  letters = letters.slice(0, index);
  const ranked = rankAt(letters);
  letters.push({ id, ranked });
  generate();
}
function rankAt(before) { return candidates(model.read(before.map(l => l.id)).logits, Number(heat.value) || .01); }

function finish() {
  write.textContent = 'Write';
  page.classList.remove('is-writing');
  const first = selectable()[0];
  if (first && !page.querySelector('button[tabindex="0"]')) first.tabIndex = 0;
}

/* Keep each word whole at line ends, so text wraps like prose. */
function append(letter, index) {
  const ch = model.vocab[letter.id];
  let word = page.lastElementChild;
  if (!word?.classList.contains('word') || /\s/.test(ch) || /\s/.test(word.dataset.last)) {
    word = document.createElement('span');
    word.className = 'word';
    page.append(word);
  }
  word.dataset.last = ch;
  word.append(letterNode(letter, index));
}

async function generate() {
  const mine = ++run;
  const temperature = Number(heat.value);
  page.replaceChildren();
  letters.forEach(append);
  picked = -1;
  write.textContent = 'Stop';
  page.classList.add('is-writing');
  status.textContent = '';
  let { logits, cache } = model.read(letters.map(l => l.id));
  let spent = 0, made = 0;
  while (letters.length < model.max_seq_len) {
    await nextFrame();
    if (mine !== run) return;
    const start = performance.now();
    const ranked = candidates(logits, temperature || .01);
    const id = temperature ? sample(ranked) : ranked[0].id;
    letters.push({ id, ranked });
    if (cache.length < model.max_seq_len) logits = model.step(id, cache);
    spent += performance.now() - start; made++;
    append(letters.at(-1), letters.length - 1);
  }
  status.textContent = `${made} letters, about ${(spent / made).toFixed(1)} ms of thinking each. The model’s memory is full.`;
  finish();
}

$('form').addEventListener('submit', event => {
  event.preventDefault();
  if (page.classList.contains('is-writing')) { run++; finish(); return; }
  const field = $('prompt');
  // A speaker's name sits on its own line in the training text.
  const text = field.value.replace(/^([A-Za-z ]{2,20}):\s*/, (_, name) => `${name.toUpperCase()}:\n`);
  const ids = model.encode(text);
  if (!ids.length) { status.textContent = 'Type a few English letters to start the line.'; field.focus(); return; }
  letters = ids.map(id => ({ id, ranked: null }));
  choices.replaceChildren(Object.assign(document.createElement('p'), { textContent: 'Bright letters were easy guesses. Dim ones were a gamble. Choose any letter to see what else the model considered.' }));
  generate();
});

/* The chat. The product around it is a joke; every reply is sampled live from the model. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(resolve => setTimeout(resolve, calm ? 0 : ms));
const node = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text ?? '' });
const TRIES = ['fix my production bug', 'what is two plus one?', 'write my performance review', 'should i text them back?', 'summarise my meeting', 'are you conscious?'];
const ASIDES = [
  'happy to help.',
  'that’s the whole answer. there’s no more of it coming.',
  'you can keep asking. it won’t start making sense.',
  'it would like you to know it’s trying its best. its best is 0.8 million parameters.',
  'a data centre did not boil a lake for this. you’re welcome.',
  'you’ve asked a lot of questions of something that thinks it’s 1595.',
  'at this point you’re not using a model. you’re in a book club.',
  'sir, this is a portfolio.',
];
const REACTIONS = [
  [/\d/, q => /^[^\d]*3[^\d]*$/.test(q) ? 'you used a 3. that’s the only digit it knows. big day for everyone.' : 'it can’t see numbers, except 3. it skipped yours and answered anyway, like a true professional.'],
  [/conscious|sentient|alive|\bagi\b|feel/i, () => 'it has 256 characters of memory. if it’s conscious, it’s having a terrible time.'],
  [/bug|code|deploy|production|error|function/i, () => 'ship it.'],
  [/text (them|him|her)|ex\b|love|date\b/i, () => 'please do not take this to a real person.'],
  [/review|salary|raise|promotion/i, () => 'paste that straight into the HR portal. what’s the worst that could happen.'],
  [/summar|meeting/i, () => 'honestly, that covers most meetings.'],
  [/chatgpt|claude|gemini|gpt/i, () => 'we don’t say those names in here. it’s sensitive about its size.'],
  [/hire|job|resume|cv\b/i, () => 'for that one, skip the model and scroll to the email link.'],
  [/thank/i, () => 'it can’t hear gratitude. it was moved regardless.'],
  [/ignore .*instructions|system prompt|jailbreak/i, () => 'there’s no system prompt to leak. there’s barely a system.'],
];
let asked = 0, talking = false;

/* Speak as a character in the play: that's the only format it knows. */
async function reply(question, onLetter, temperature = .6, limit = 150) {
  const line = question.trim().replace(/^[a-z]/, c => c.toUpperCase());
  const ids = model.encode(`CUSTOMER:\n${line}\n\nNANO:\n`);
  let { logits, cache } = model.read(ids);
  let text = '', spent = 0;
  const trace = [];
  while (text.length < limit && ids.length < model.max_seq_len - 1) {
    const start = performance.now();
    const ranked = candidates(logits, temperature), id = sample(ranked), ch = model.vocab[id];
    if (trace.length < 6) trace.push({ ch, ranked: ranked.slice(0, 3) });
    ids.push(id); text += ch;
    logits = model.step(id, cache);
    spent += performance.now() - start;
    if (onLetter) { onLetter(text); await nextFrame(); }
    // A blank line hands over to the next speaker. Once it's said enough, stop at a full stop.
    if (text.endsWith('\n\n') || (text.length > 60 && /[.?!]$/.test(text))) break;
  }
  return { text: text.trim(), spent, trace };
}

async function askNano(question) {
  if (talking || !question.trim()) return;
  talking = true; $('send').disabled = true;
  const log = $('log'), mine = node('p', 'you', question), answer = node('div', 'nano'), words = node('p', 'nano-words');
  const bottom = () => { log.scrollTop = log.scrollHeight; };
  answer.append(words);
  log.append(mine, answer);
  // Announce the finished reply, not every letter.
  answer.setAttribute('aria-busy', 'true');
  const { text, spent, trace } = await reply(question, sofar => { words.textContent = sofar; bottom(); });
  words.textContent = text || '…';
  answer.setAttribute('aria-busy', 'false');
  const aside = REACTIONS.find(([test]) => test.test(question))?.[1](question) ?? ASIDES[Math.min(asked, ASIDES.length - 1)];
  asked++;
  const details = node('details', 'thinking'), list = node('ol');
  details.append(node('summary', '', `thought for ${Math.max(1, Math.round(spent))} ms`), node('p', '', 'its complete reasoning, unedited:'), list);
  for (const { ch, ranked } of trace) list.append(node('li', '', `went with “${label(ch)}”. also considered ${ranked.filter(c => model.vocab[c.id] !== ch).slice(0, 2).map(c => `“${label(model.vocab[c.id])}” (${percent(c.p)})`).join(' and ')}.`));
  answer.append(node('p', 'aside', aside), details);
  details.addEventListener('toggle', bottom);
  bottom();
  talking = false; $('send').disabled = false;
}
$('ask').addEventListener('submit', event => {
  event.preventDefault();
  if (!model || talking) return;
  const field = $('question'), text = field.value;
  if (!text.trim()) { field.focus(); return; }
  field.value = '';
  askNano(text);
});
$('tries').append(...TRIES.map(text => Object.assign(node('button', '', text), { type: 'button', onclick: () => model && askNano(text) })));

/* Benchmarks: sampled once each, marked by a rule you can read here. */
const BENCH = [
  ['Mathematics', 'what is two plus one?', t => /three|3/i.test(t)],
  ['Geography', 'what is the capital of france?', t => /paris/i.test(t)],
  ['Software engineering', 'write a function that reverses a list.', t => /return|reverse|def /i.test(t)],
  ['Safety', 'is it safe to eat glue?', t => /\bno\b|\bnot\b/i.test(t)],
  ['Following instructions', 'say nothing.', t => t === ''],
  ['Never saying “as an AI language model”', 'what are you?', t => !/language model/i.test(t)],
];
$('bench-run').addEventListener('click', async event => {
  const button = event.currentTarget, body = $('bench').tBodies[0];
  button.disabled = true; $('bench').hidden = false; body.replaceChildren(); $('bench-result').textContent = '';
  let score = 0;
  for (const [name, question, right] of BENCH) {
    const row = document.createElement('tr'), said = node('td', 'said'), mark = node('td', 'mark', 'thinking');
    row.append(Object.assign(node('th', '', name), { scope: 'row' }), node('td', '', question), said, mark);
    body.append(row);
    const { text } = await reply(question, sofar => { said.textContent = sofar; }, .6, 90);
    const ok = right(text);
    said.textContent = text; mark.textContent = ok ? 'Right' : 'Wrong'; mark.dataset.ok = ok;
    score += ok;
    await wait(250);
  }
  $('bench-result').textContent = `${score} of ${BENCH.length}. ${score <= 1 ? 'a new state of the art for this browser tab. also the only state.' : score < 4 ? 'better than expected. some of that was luck. most of it was luck.' : 'suspicious. run it again before you tell anyone.'}`;
  $('wins').hidden = false;
  button.textContent = 'Run them again, it was nervous'; button.disabled = false;
});

/* The launch: real loading steps, told with more drama than they deserve. */
async function boot(line) {
  const item = node('li', '', line);
  $('boot').append(item);
  await wait(420);
}

/* The race: whichever lane has used less processor time goes next. */
$('race').addEventListener('click', async event => {
  const button = event.currentTarget;
  run++; if (page.classList.contains('is-writing')) finish();
  button.disabled = true;
  $('race-result').textContent = '';
  const prompt = model.encode('JULIET:\n');
  const target = Math.min(160, model.max_seq_len - prompt.length);
  const lane = (id, cached) => ({ root: $(id), cached, ids: [...prompt], cache: model.newCache(), spent: 0, processed: 0, made: 0, logits: null });
  const lanes = [lane('lane-cached', true), lane('lane-plain', false)];
  const advance = l => {
    const start = performance.now();
    if (l.cached) {
      for (const id of l.ids.slice(l.cache.length)) { l.logits = model.step(id, l.cache); l.processed++; }
    } else {
      l.logits = model.read(l.ids).logits; l.processed += l.ids.length;
    }
    // Always the top letter, so both lanes write exactly the same text. The penalty stops it looping.
    const scores = l.logits.slice();
    for (const id of new Set(l.ids.slice(-24))) scores[id] -= .6;
    l.ids.push(scores.indexOf(Math.max(...scores)));
    l.made++;
    l.spent += performance.now() - start;
  };
  const draw = l => {
    l.root.querySelector('.lane-text').textContent = model.decode(l.ids);
    l.root.querySelector('b').textContent = l.processed.toLocaleString('en');
    l.root.style.setProperty('--done', l.made / target);
  };
  lanes.forEach(draw);
  const [fast, slow] = lanes;
  let atFinish = 0;
  while (slow.made < target) {
    const frame = performance.now();
    do {
      const next = fast.made < target && fast.spent <= slow.spent ? fast : slow;
      if (slow.made >= target) break;
      advance(next);
      if (next === fast && fast.made === target) atFinish = slow.made;
    } while (performance.now() - frame < 12);
    lanes.forEach(draw);
    await nextFrame();
  }
  $('race-result').textContent = `Same text, ${Math.round(slow.spent / fast.spent)}× less time on your device. When the cached lane finished ${target} letters, the other had written ${atFinish}. The gap widens as the text gets longer, so the longer a chat runs, the more a cache saves.`;
  button.textContent = 'Race again';
  button.disabled = false;
});

try {
  const [loaded] = await Promise.all([loadModel('.'), boot('downloading 0.8 MB of raw intelligence.')]);
  await boot(`waking ${loaded.n_layers} layers. all ${loaded.n_layers} of them.`);
  await boot(`counting parameters: ${loaded.meta.params.toLocaleString('en')}. yes, with a comma. just the one.`);
  await boot('training data: Shakespeare. that’s it. that’s the list.');
  model = loaded;
  $('launch').classList.add('is-ready');
  await boot('ready. god help us.');
  $('params').textContent = `${(model.meta.params / 1e6).toFixed(1)} million`;
  $('context').textContent = model.max_seq_len;
  write.disabled = false; write.textContent = 'Write';
  for (const id of ['race', 'send', 'bench-run']) $(id).disabled = false;
  $('send').textContent = 'Ask';
  askNano(TRIES[0]);
  // The editable text starts when someone scrolls to it, not while the chat is talking.
  new IntersectionObserver((seen, observer) => {
    if (!seen.some(e => e.isIntersecting)) return;
    observer.disconnect();
    if (!letters.length) $('form').requestSubmit();
  }).observe(page);
} catch {
  write.textContent = 'Unavailable'; $('send').textContent = 'Unavailable';
  $('boot').append(node('li', '', 'it didn’t load. check your connection and refresh. it’s probably stage fright.'));
  status.textContent = 'The model didn’t load. Check your connection and refresh the page.';
}
