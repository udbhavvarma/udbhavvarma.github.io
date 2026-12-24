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
  model = await loadModel('.');
  $('params').textContent = `${(model.meta.params / 1e6).toFixed(1)} million`;
  $('context').textContent = model.max_seq_len;
  write.disabled = false; write.textContent = 'Write'; $('race').disabled = false;
  $('form').requestSubmit();
} catch {
  write.textContent = 'Unavailable';
  status.textContent = 'The model didn’t load. Check your connection and refresh the page.';
}
