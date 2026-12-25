export const MODELS = [
  ['gpt2', 'GPT-2', '50k'], ['gpt4', 'GPT-4', '100k'], ['gpt4o', 'GPT-4o', '200k'],
  ['llama3', 'Llama 3', '128k'], ['deepseek', 'DeepSeek V3', '128k'], ['gemma3', 'Gemma 3', '262k'], ['qwen3', 'Qwen 3', '152k'],
];
/* Share of income one conversation takes, compared with an English speaker in the US. */
export const incomeBite = (tax, gdp, usGdp) => tax * usGdp / gdp;
/* Profit per user as a share of the price they pay. usage is in millions of English tokens a month. */
export function margin({ tax, gdp, usGdp, price, usage, rate, local }) {
  const paid = local ? price * Math.min(1, Math.max(.2, gdp / usGdp)) : price;
  return (paid - usage * tax * rate) / paid;
}

const RAMP = ['#38261f', '#61382a', '#8f4a2f', '#bf5d34', '#ea7440', '#ff9f72', '#ffd6bf'];
const BLUE = ['#2f5f88', '#4f9dde'];
const VIEWS = {
  tax: { stops: [1, 1.25, 1.5, 2, 3, 5, 9], colours: [BLUE[1], ...RAMP], labels: ['Under 1×', '1–1.25×', '1.25–1.5×', '1.5–2×', '2–3×', '3–5×', '5–9×', 'Over 9×'] },
  income: { stops: [1, 2, 4, 8, 16, 32, 64], colours: [BLUE[1], ...RAMP], labels: ['Under 1× the US', '1–2×', '2–4×', '4–8×', '8–16×', '16–32×', '32–64×', 'Over 64×'] },
  profit: { stops: [-1, -.25, 0, .25, .5], colours: [RAMP[5], RAMP[4], RAMP[2], '#27435a', BLUE[0], BLUE[1]], labels: ['Below −100%', '−100% to −25%', '−25% to 0%', '0% to 25%', '25% to 50%', 'Over 50%'] },
};

function app(data) {
  const $ = id => document.getElementById(id);
  const make = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
  const svg = tag => document.createElementNS('http://www.w3.org/2000/svg', tag);
  const { countries, languages, shapes, extra } = data;
  const order = MODELS.map(([key]) => data.tokenizers.indexOf(key));
  const byId = new Map(countries.map(c => [c.id, c]));
  const usGdp = byId.get('US').gdp;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { model: still ? 2 : 0, view: 'tax', country: 'IN', language: 'mya' };
  const at = list => list[order[state.model]];
  const times = v => `${v >= 10 ? Math.round(v) : v.toFixed(1)}×`;
  const people = m => m >= 1000 ? `${(m / 1000).toFixed(1)} billion people` : m >= 1 ? `${Math.round(m)} million people` : 'under a million people';
  const model = () => MODELS[state.model][1];
  const short = name => name.replace(/ \(.*\)$/, '');

  const business = () => ({ price: +$('price').value, usage: +$('usage').value, rate: +$('rate').value, local: $('local').checked });
  const value = c => state.view === 'tax' ? at(c.tax) : state.view === 'income' ? incomeBite(at(c.tax), c.gdp, usGdp) : margin({ tax: at(c.tax), gdp: c.gdp, usGdp, ...business() });
  const colour = v => { const { stops, colours } = VIEWS[state.view]; const i = stops.findIndex(s => v < s); return colours[i < 0 ? stops.length : i]; };
  const describe = c => {
    const v = value(c);
    if (state.view === 'tax') return `${times(v)} the English token count`;
    if (state.view === 'income') return `${times(v)} the US cost relative to income`;
    const paid = business().price * (business().local ? Math.min(1, Math.max(.2, c.gdp / usGdp)) : 1), money = v * paid;
    return `${v < 0 ? '−' : ''}${Math.abs(Math.round(v * 100))}% gross margin, or ${money < 0 ? '−' : ''}$${Math.abs(money).toFixed(2)} per person a month`;
  };

  /* Controls */
  const modelButtons = MODELS.map(([, name, vocabulary], i) => {
    const b = make('button', { type: 'button' }, name, make('small', {}, vocabulary));
    b.addEventListener('click', () => { stopIntro(); state.model = i; draw(); });
    return b;
  });
  document.querySelector('#models div').append(...modelButtons);
  const viewButtons = [...document.querySelectorAll('[data-view]')];
  viewButtons.forEach(b => b.addEventListener('click', () => { stopIntro(); state.view = b.dataset.view; draw(); }));
  for (const id of ['price', 'usage', 'rate', 'local']) $(id).addEventListener('input', draw);

  /* Map */
  const map = $('map'), paths = new Map(), tip = $('tip');
  for (const d of extra) { const p = svg('path'); p.setAttribute('d', d); p.setAttribute('class', 'no-data'); map.append(p); }
  for (const [id, d] of Object.entries(shapes)) {
    const p = svg('path'), c = byId.get(id);
    p.setAttribute('d', d);
    if (!c) p.setAttribute('class', 'no-data');
    else {
      paths.set(id, p);
      p.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch') return;
        tip.hidden = false;
        tip.replaceChildren(make('strong', {}, c.name), make('span', {}, describe(c)));
        tip.style.left = `${Math.min(innerWidth - tip.offsetWidth - 12, event.clientX + 16)}px`;
        tip.style.top = `${Math.max(8, event.clientY - tip.offsetHeight - 12)}px`;
      });
      p.addEventListener('pointerleave', () => { tip.hidden = true; });
      p.addEventListener('click', () => { stopIntro(); state.country = id; draw(); });
    }
    map.append(p);
  }
  const outline = svg('path'); outline.setAttribute('class', 'outline'); map.append(outline);
  const sorted = [...countries].sort((a, b) => a.name.localeCompare(b.name));
  $('pick').append(...sorted.map(c => make('option', { value: c.id }, c.name)));
  $('pick').addEventListener('change', event => { stopIntro(); state.country = event.target.value; draw(); });

  /* Language search */
  const names = new Map(Object.entries(languages).map(([code, l]) => [l.name.toLowerCase(), code]));
  $('languages').append(...Object.values(languages).filter(l => l.tag !== 'en').map(l => l.name).sort().map(name => make('option', { value: name })));
  const field = $('language');
  field.value = languages[state.language].name;
  field.addEventListener('focus', () => field.select());
  const search = final => {
    const q = field.value.trim().toLowerCase();
    const code = names.get(q) ?? (final && q ? [...names].find(([n]) => n.startsWith(q))?.[1] : null);
    $('compare-error').textContent = final && !code ? 'There’s no full translation in that language here. Try Tamil, Yoruba or Lao.' : '';
    if (code) { state.language = code; if (final) field.value = languages[code].name; sentences(); }
  };
  field.addEventListener('input', () => search(false));
  field.addEventListener('change', () => search(true));

  function sentences() {
    const card = code => {
      const l = languages[code], n = at(l.n);
      const strip = make('div', { className: 'tokens' }); strip.setAttribute('aria-hidden', 'true');
      strip.append(...Array.from({ length: n }, () => make('i')));
      const text = make('p', { lang: l.tag, dir: l.rtl ? 'rtl' : 'ltr' }, l.text);
      return make('div', { className: code === 'eng' ? 'english' : '' }, make('h3', {}, make('span', {}, short(l.name)), make('b', {}, `${n} tokens`)), strip, text);
    };
    $('sentences').replaceChildren(card('eng'), card(state.language));
  }

  function finding() {
    const values = countries.map(c => [c, value(c)]);
    const total = list => list.reduce((sum, [c]) => sum + c.pop, 0);
    if (state.view === 'tax') {
      const hit = values.filter(([, v]) => v >= 2);
      return [people(total(hit)), ` live in the ${hit.length} countries where the average token ratio on ${model()}’s tokenizer is 2× or higher.`];
    }
    if (state.view === 'income') {
      const hit = values.filter(([, v]) => v >= 10);
      return [people(total(hit)), ` live where the same ${model()} conversation costs at least ten times as much, relative to income, as it does in the US.`];
    }
    const hit = values.filter(([, v]) => v < 0);
    return hit.length ? [`Gross margin is negative in ${hit.length} of ${countries.length} countries`, `, home to ${people(total(hit))}.`] : ['Gross margin is positive everywhere', '. Try another tokenizer or heavier usage.'];
  }

  function draw() {
    modelButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === state.model)));
    viewButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
    $('business').hidden = state.view !== 'profit';
    $('price-out').textContent = `$${$('price').value}`;
    $('usage-out').textContent = `${$('usage').value} million`;
    $('rate-out').textContent = `$${(+$('rate').value).toFixed(2)}`;
    for (const [id, p] of paths) p.style.fill = colour(value(byId.get(id)));
    outline.setAttribute('d', shapes[state.country] ?? '');
    const [big, rest] = finding();
    $('finding').replaceChildren(make('strong', {}, big), rest);
    const { colours, labels } = VIEWS[state.view];
    $('legend').replaceChildren(...labels.map((l, i) => { const s = make('span', {}, make('i'), l); s.firstChild.style.background = colours[i]; return s; }), make('span', {}, make('i', { className: 'none' }), 'No data'));

    const c = byId.get(state.country);
    $('pick').value = c.id;
    $('country-line').replaceChildren(make('strong', {}, describe(c)), ` with ${model()}, for ${people(c.pop)}.`);
    const widest = Math.max(4, ...c.langs.map(([k]) => at(languages[k].tax)));
    $('country-langs').replaceChildren(...c.langs.map(([k, share]) => {
      const v = at(languages[k].tax);
      const row = make('button', { type: 'button', disabled: k === 'eng' }, make('span', {}, short(languages[k].name), make('small', {}, `${share < 1 ? 'under 1' : Math.round(share)}% speak it`)), make('i'), make('b', {}, times(v)));
      row.children[1].style.setProperty('--w', v / widest);
      row.addEventListener('click', () => { state.language = k; field.value = languages[k].name; $('compare-error').textContent = ''; sentences(); document.querySelector('.compare').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });
      if (k !== 'eng') row.setAttribute('aria-label', `${short(languages[k].name)}, ${times(v)} the English token count. Compare a sentence.`);
      return row;
    }));
    sentences();
  }

  /* One opening sequence: three generations of the same company's tokenizer. Any click takes over. */
  let timers = [];
  const stopIntro = () => { timers.forEach(clearTimeout); timers = []; };
  draw();
  if (!still) timers = [[1, 1800], [2, 3800]].map(([m, wait]) => setTimeout(() => { state.model = m; draw(); }, wait));
  const scroller = $('map-scroll');
  scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) * .72;

  const hindi = languages.hin.tax, find = key => hindi[data.tokenizers.indexOf(key)];
  $('move-model').textContent = `Hindi’s token ratio is ${times(find('gpt4o'))} on GPT-4o and ${times(find('qwen3'))} on Qwen 3. Chinese drops below 1× on DeepSeek, Gemma and Qwen. Compare models on price per message in the languages you serve, because the lowest price per token can produce the highest bill.`;
  const head = ['Country', 'People, millions', ...MODELS.map(m => m[1])];
  $('table').append(make('thead', {}, make('tr', {}, ...head.map(h => make('th', { scope: 'col' }, h)))), make('tbody', {}, ...sorted.map(c => make('tr', {}, make('th', { scope: 'row' }, c.name), make('td', {}, c.pop.toFixed(1)), ...order.map(i => make('td', {}, `${c.tax[i].toFixed(2)}×`))))));
}

if (typeof document !== 'undefined') {
  fetch('data.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(app)
    .catch(error => { console.error(error); document.getElementById('finding').textContent = 'The map data didn’t load. Refresh to try again.'; });
}
