import { LAWS } from './core/catalogue.js';
import { MAX_BYTES, draftNotice, fixPrompt, scan, verdict, wanted } from './core/scan.js';
import { SAMPLE, SAMPLE_NAME } from './sample.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.flat().filter(k => k != null && k !== false)); return n; };
const many = (n, word, plural = `${word}s`) => `${n} ${n === 1 ? word : plural}`;
const laws = () => [...document.querySelectorAll('[name=law]:checked')].map(i => i.value);
const fail = message => { $('error').textContent = message; };

const days = Math.ceil((Date.UTC(2027, 4, 13) - Date.now()) / 864e5);
$('countdown').textContent = days > 0 ? `${many(days, 'day')} until most DPDP duties start` : 'India’s DPDP duties are in force';
if (!('webkitdirectory' in $('folder'))) $('folder-label').hidden = true;

let busy = false;
async function check(name, load) {
  if (busy) return;
  fail('');
  if (!laws().length) { fail('Choose at least one place your users live.'); return; }
  busy = true;
  try {
    const files = await load();
    const result = scan(files, { laws: laws() });
    if (!result.files) { fail('I found no code I can read there. Choose the folder that holds your app’s source.'); return; }
    show(result, name);
  } catch (e) { fail(e.message?.startsWith('!') ? e.message.slice(1) : 'I couldn’t read that. Try again, or choose the folder instead.'); }
  finally { busy = false; }
}

$('folder').addEventListener('change', event => {
  const chosen = [...event.target.files];
  if (!chosen.length) return;
  const root = chosen[0].webkitRelativePath.split('/')[0];
  check(root, async () => {
    const keep = chosen.map(file => ({ file, path: file.webkitRelativePath.split('/').slice(1).join('/') })).filter(x => wanted(x.path, x.file.size));
    return Promise.all(keep.map(async x => ({ path: x.path, text: await x.file.text() })));
  });
  event.target.value = '';
});
$('try').addEventListener('click', () => check(SAMPLE_NAME, async () => SAMPLE));

const REPO_LIMIT = 400;
let skipped = 0;
$('repo-form').addEventListener('submit', event => {
  event.preventDefault();
  const m = $('repo').value.trim().match(/^(?:https?:\/\/)?(?:www\.)?(?:github\.com\/)?([\w-]+)\/([\w.-]+?)(?:\.git)?(?:\/.*)?$/);
  if (!m) { fail('Paste a link like github.com/you/your-app.'); $('repo').focus(); return; }
  const [, owner, repo] = m, button = event.submitter ?? $('repo-form').querySelector('button');
  button.textContent = 'Reading'; button.disabled = true;
  check(`${owner}/${repo}`, async () => {
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/HEAD?recursive=1`);
    if (res.status === 404) throw new Error('!I can’t see that repository. If it’s private, choose the folder on your computer instead.');
    if (res.status === 403 || res.status === 429) throw new Error('!GitHub limits how many repositories I can read in an hour. Choose the folder instead, or try later.');
    if (!res.ok) throw new Error();
    const all = (await res.json()).tree.filter(t => t.type === 'blob' && wanted(t.path, t.size)), list = all.slice(0, REPO_LIMIT), out = [];
    skipped = all.length - list.length;
    await Promise.all(Array.from({ length: 12 }, async () => {
      for (let t; (t = list.shift());) {
        const file = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${t.path.split('/').map(encodeURIComponent).join('/')}`);
        if (!file.ok) throw new Error('!Some files didn’t load, so I stopped. Check your connection and try again.');
        out.push({ path: t.path, text: (await file.text()).slice(0, MAX_BYTES) });
      }
    }));
    return out.sort((a, b) => a.path.localeCompare(b.path));
  }).finally(() => { button.textContent = 'Check'; button.disabled = false; });
});

const GROUPS = [
  ['fix', 'Fix these', 'The evidence is in your code.'],
  ['missing', 'I couldn’t find these', 'They may exist under a name I don’t recognise, or somewhere outside this code.'],
  ['ask', 'Only you can answer these', 'The code raises the question but can’t settle it.'],
];
const finding = f => el('article', { className: 'finding' },
  el('h3', { textContent: f.title }), el('p', { textContent: f.why }),
  f.evidence.length ? el('ul', { className: 'code', tabIndex: 0, ariaLabel: 'Lines in your code' }, f.evidence.map(e => el('li', {}, el('small', { textContent: `${e.path}, line ${e.line}` }), el('code', {}, el('mark', { textContent: e.code }))))) : null,
  el('p', { className: 'do', textContent: f.fix }),
  el('ul', { className: 'cites', ariaLabel: 'Law' }, f.laws.map(l => el('li', {}, el('b', { textContent: LAWS[l.law].name }), l.ref))));

function dataMap(r) {
  if (!r.data.length && !r.recipients.length) return null;
  const known = r.policies.length > 0;
  const row = (x, what) => el('tr', {}, el('th', { scope: 'row', textContent: x.name }), el('td', { textContent: what }), known ? el('td', {}, x.id === 'password' ? '' : x.inPolicy ? 'In your policy' : el('span', { className: 'no', textContent: 'Not in your policy' })) : null);
  const table = rows => el('table', {}, el('tbody', {}, rows));
  return el('section', { className: 'flow' },
    r.data.length ? [el('h2', { textContent: 'What your app collects' }), table(r.data.map(d => row(d, `${d.at[0].path}, line ${d.at[0].line}`)))] : null,
    r.recipients.length ? [el('h2', { textContent: 'Who receives it', style: r.data.length ? 'margin-top:44px' : '' }), table(r.recipients.map(x => row(x, x.does[0].toUpperCase() + x.does.slice(1))))] : null);
}

function show(r, name) {
  const [word, line] = verdict(r);
  $('start').hidden = true;
  $('answer').replaceChildren(`${word}.`, el('span', { textContent: line }));
  $('answer').hidden = false;
  const again = el('button', { type: 'button', className: 'plain', textContent: 'Check something else', onclick: () => {
    $('results').hidden = true; $('answer').hidden = true; $('start').hidden = false; skipped = 0;
    $('title').scrollIntoView(); $('try').focus({ preventScroll: true });
  } });
  const said = el('p', { role: 'status' });
  const copy = async (text, done) => {
    try { await navigator.clipboard.writeText(text); said.textContent = done; }
    catch { said.textContent = 'Your browser blocked copying. Allow clipboard access and try again.'; }
  };
  const actions = r.findings.length ? el('section', { className: 'next' },
    el('h2', { textContent: 'Give it to your coding agent' }),
    el('p', { textContent: 'The prompt lists every problem with its file, line and law. It tells the agent to confirm each one first, and never to invent a retention period or a legal claim.' }),
    el('button', { type: 'button', textContent: 'Copy the fix prompt', onclick: () => copy(fixPrompt(r), 'Copied. Paste it into Cursor, Claude Code or whatever wrote the app.') }),
    el('button', { type: 'button', textContent: 'Copy a draft notice', onclick: () => copy(draftNotice(r), 'Copied. It lists what your code collects and who receives it. Fill in every TODO.') }), said) : null;
  $('results').replaceChildren(...[
    el('div', { className: 'summary' }, el('p', { textContent: `${name}. ${many(r.files, 'file')} read.${skipped ? ` I left out ${many(skipped, 'more file')}, so choose the folder for a full check.` : ''}` }), again),
    dataMap(r),
    ...GROUPS.map(([level, title, note]) => {
      const list = r.findings.filter(f => f.level === level);
      return list.length ? el('section', { className: 'group' }, el('h2', { textContent: title }), el('p', { textContent: note }), list.map(finding)) : null;
    }),
    actions,
  ].filter(Boolean));
  $('results').hidden = false;
  again.focus({ preventScroll: true });
  $('title').scrollIntoView();
}
