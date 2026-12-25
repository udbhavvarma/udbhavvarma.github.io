/* Is this legal? The scanner. Takes [{ path, text }], returns findings that each point at a file and line.
   Shared by the web page and the command line. No network, no dependencies. */
import { DATA, LAWS, RECIPIENTS } from './catalogue.js';

const SKIP_DIR = /(^|\/)(node_modules|\.git|\.next|\.nuxt|\.svelte-kit|\.vercel|dist|build|out|coverage|vendor|__pycache__|\.?venv|site-packages|__tests__|__mocks__|tests?|e2e|fixtures|cypress|\.storybook)\//;
const SKIP_FILE = /(\.min\.(js|css)|\.map|\.d\.ts|\.(test|spec|stories)\.\w+|-lock\.\w+|\.lock|\/?package-lock\.json)$|(^|\/)test_[^/]+\.py$/;
const CODE = /\.(jsx?|tsx?|mjs|cjs|vue|svelte|astro|html?|py|rb|php|go|prisma|sql|graphql|rules)$/i;
const PROSE = /\.(mdx?|txt)$/i;
export const MAX_BYTES = 400_000;
export function wanted(path, size = 0) {
  if (SKIP_DIR.test(path) || SKIP_FILE.test(path) || size > MAX_BYTES) return false;
  return CODE.test(path) || /(^|\/)package\.json$/.test(path) || (PROSE.test(path) && isPolicyPath(path));
}
const isPolicyPath = path => /privacy|datenschutz|data-?protection|(^|\/)legal/i.test(path) && !/\.(css|json|sql|prisma|rules)$/i.test(path);

/* Blank out comments but keep every line where it was, so line numbers stay true. */
export function stripComments(text, path = '') {
  if (PROSE.test(path)) return text;
  const keep = s => s.replace(/[^\n]/g, ' ');
  if (/\.(html?|vue|svelte|astro)$/i.test(path)) text = text.replace(/<!--[\s\S]*?-->/g, keep);
  if (/\.(py|rb)$/i.test(path)) return text.replace(/(^|\s)#.*$/gm, keep);
  if (/\.sql$/i.test(path)) return text.replace(/--.*$/gm, keep).replace(/\/\*[\s\S]*?\*\//g, keep);
  let out = '', quote = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i], two = c + text[i + 1];
    if (quote) {
      out += c;
      if (c === '\\') { out += text[++i] ?? ''; continue; }
      if (c === quote || (c === '\n' && quote !== '`')) quote = '';
    } else if (c === '"' || c === "'" || c === '`') { quote = c; out += c; }
    else if (two === '//' && text[i - 1] !== ':') { while (i < text.length && text[i] !== '\n') { out += ' '; i++; } i--; }
    else if (two === '/*') { const end = text.indexOf('*/', i + 2), stop = end < 0 ? text.length : end + 2; out += keep(text.slice(i, stop)); i = stop - 1; }
    else out += c;
  }
  return out;
}
const prose = text => text.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/^\s*(import|export)\b.*$/gm, ' ').replace(/<[^>]+>/g, ' ').replace(/\{['"`]\s*['"`]\}/g, ' ').replace(/&\w+;/g, ' ').replace(/\s+/g, ' ').trim();
/* Never repeat a secret in a report. */
export const mask = s => s.replace(/((?:sk|pk|rk|key|ghp|gho|AKIA|eyJ|xox[bp]|re|gsk)[-_]?[\w-]{3})[\w.-]{12,}/g, '$1••••');

export function scan(files, { laws = Object.keys(LAWS) } = {}) {
  const src = files.filter(f => wanted(f.path, f.text.length)).map(f => {
    const code = stripComments(f.text, f.path);
    return { path: f.path, code, lines: code.split('\n') };
  });
  const policies = src.filter(f => isPolicyPath(f.path) && /\.(tsx?|jsx?|html?|mdx?|txt|vue|svelte|astro)$/i.test(f.path) && !/(^|\/)api\//.test(f.path)).map(f => ({ ...f, words: prose(f.code) })).filter(f => f.words.length > 300 && /privacy|personal (data|information)/i.test(f.words));
  const policy = policies.map(p => p.words).join('\n');
  const app = src.filter(f => !policies.some(p => p.path === f.path) && !PROSE.test(f.path));

  const find = (re, where = () => true, limit = 6) => {
    const hits = [];
    for (const f of app) {
      if (!where(f)) continue;
      for (let i = 0; i < f.lines.length && hits.length < limit; i++) if (re.test(f.lines[i])) hits.push(cite(f, i));
      if (hits.length >= limit) break;
    }
    return hits;
  };
  const cite = (f, i) => ({ path: f.path, line: i + 1, code: mask(f.lines[i].trim()).slice(0, 180) });
  const any = re => app.some(f => re.test(f.code));

  /* 1. Who receives data */
  const isCode = f => !/package\.json$/.test(f.path);
  const recipients = RECIPIENTS.map(r => {
    const at = r.match.flatMap(re => find(re, isCode, 3)).filter((h, i, a) => a.findIndex(x => x.path === h.path && x.line === h.line) === i);
    return at.length ? { id: r.id, name: r.name, kind: r.kind, does: r.does, at, inPolicy: policy ? r.policy.test(policy) : null } : null;
  }).filter(Boolean);

  /* 2. What is collected: form fields, request bodies, schemas and device APIs. Not every variable called "name". */
  const schema = f => /\.(prisma|sql)$/i.test(f.path) || /(^|\/)(schema|models?|entities|types)(\/|\.)/i.test(f.path);
  const data = DATA.map(d => {
    const n = `(?:${d.names})`;
    const field = new RegExp(`(?:name|id|autoComplete|autocomplete|v-model|bind:value)\\s*=\\s*["'{]+(?:[\\w.]+\\.)?${n}["'}]|(?:\\.get|register)\\(\\s*["']${n}["']|req(?:uest)?\\.(?:body|json|form)\\b[^;\\n]{0,20}[.\\[]["']?${n}\\b|\\bset${n}\\b|\\{[^}\\n]*\\b${n}\\b[^}\\n]*\\}\\s*=\\s*(?:await\\s+)?req`, 'i');
    const column = new RegExp(`^\\s*["'\`]?${n}["'\`]?\\s*(?::|\\?:|\\s+(?:String|Int|DateTime|text|varchar|date|numeric|integer|bigint|uuid|citext|char)\\b)`, 'i');
    const type = d.id === 'email' ? /type\s*=\s*["']email["']/i : d.id === 'phone' ? /type\s*=\s*["']tel["']/i : d.id === 'password' ? /type\s*=\s*["']password["']/i : null;
    const at = [...find(field, undefined, 3), ...find(column, schema, 3), ...(type ? find(type, undefined, 2) : []), ...(d.api ? find(d.api, undefined, 2) : [])].filter((h, i, a) => a.findIndex(x => x.path === h.path && x.line === h.line) === i).slice(0, 4);
    return at.length ? { id: d.id, name: d.name, sensitive: !!d.sensitive, at, inPolicy: policy ? d.policy.test(policy) : null } : null;
  }).filter(Boolean);
  const personal = data.length > 0;

  /* 3. Findings */
  const out = [];
  const add = (level, id, title, why, fix, refs, evidence = []) => {
    const kept = Object.entries(refs).filter(([law]) => laws.includes(law)).map(([law, ref]) => ({ law, ref }));
    if (kept.length) out.push({ id, level, title, why, fix, laws: kept, evidence });
  };
  const names = list => list.map(x => x.name).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const trackers = recipients.filter(r => r.kind === 'tracker' || r.kind === 'ads'), ads = recipients.filter(r => r.kind === 'ads'), llms = recipients.filter(r => r.kind === 'llm');

  const secrets = [
    ...find(/(?:NEXT_PUBLIC|VITE|REACT_APP|EXPO_PUBLIC|NUXT_PUBLIC)_\w*(?:SECRET|SERVICE_ROLE|PRIVATE_KEY|OPENAI|ANTHROPIC|GROQ)\w*/),
    ...find(/dangerouslyAllowBrowser\s*:\s*true/),
    ...find(/['"`](?:sk-(?:proj-|ant-)?[\w-]{20,}|sk_live_\w{16,}|AKIA[A-Z0-9]{16}|gsk_\w{20,}|-----BEGIN (?:RSA )?PRIVATE KEY)/),
  ];
  if (secrets.length) add('fix', 'exposed-secret', 'A secret key ships to every visitor’s browser', 'Anyone can read a bundled key from the page source. With a database or LLM key, they can read user data or spend your credits.', 'Move the call to a server route, read the key from a server-only variable, and rotate the exposed key today.', { dpdp: 'Act s.8(5), Rule 6: reasonable security safeguards', gdpr: 'Art. 32: security of processing', ccpa: '§1798.100(e): reasonable security' }, secrets.slice(0, 5));

  const openRules = find(/allow\s+(?:read|write|read\s*,\s*write|get|list|create|update|delete)[^;]*:\s*if\s+true/, f => /\.rules$/.test(f.path));
  const tables = app.filter(f => /\.sql$/i.test(f.path)).flatMap(f => f.lines.map((l, i) => ({ m: l.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:"?public"?\.)?"?(\w+)"?/i), hit: cite(f, i) })).filter(x => x.m));
  const sql = app.filter(f => /\.sql$/i.test(f.path)).map(f => f.code).join('\n');
  const noRls = recipients.some(r => r.id === 'supabase') ? tables.filter(({ m }) => !new RegExp(`alter\\s+table\\s+(?:only\\s+)?(?:"?public"?\\.)?"?${m[1]}"?\\s+enable\\s+row\\s+level\\s+security`, 'i').test(sql)).map(x => x.hit) : [];
  if (openRules.length || noRls.length) add('fix', 'open-database', 'Your database doesn’t check who is asking', openRules.length ? 'A rule set to “if true” lets anyone on the internet use that data.' : 'Supabase tables without row level security can be read with the public key that ships in your app.', openRules.length ? 'Limit each rule to the signed-in owner, such as request.auth.uid == resource.data.userId.' : 'Run ALTER TABLE … ENABLE ROW LEVEL SECURITY on each table, then add a policy that matches auth.uid() to the row’s owner.', { dpdp: 'Act s.8(5), Rule 6: access control over personal data', gdpr: 'Art. 32 and Art. 25: security and protection by default', ccpa: '§1798.100(e): reasonable security' }, [...openRules, ...noRls].slice(0, 6));

  const plain = [...find(/\b(?:user|account|row|existing\w*|dbUser|record)\??\.password\s*={2,3}\s*\w|\bpassword\s*={2,3}\s*(?:user|account|row|dbUser|record)\??\.password/), ...find(/createHash\(\s*['"](?:md5|sha1)['"]\s*\)[^\n]*pass|hashlib\.(?:md5|sha1)\([^\n]*pass/i)];
  if (plain.length) add('fix', 'weak-password', 'Passwords look like they’re stored in plain text or a fast hash', 'If the table leaks, every password leaks with it, including on other sites where people reused it.', 'Hash with argon2id or bcrypt and compare with the library’s verify function, or hand sign-in to an auth provider.', { dpdp: 'Act s.8(5), Rule 6: reasonable security safeguards', gdpr: 'Art. 32: security of processing', ccpa: '§1798.150: breaches caused by weak security' }, plain.slice(0, 4));

  const logged = find(/(?:console\.(?:log|info|debug)|logger\.\w+|print)\s*\([^\n]*(?:\b(?:req|request)\.body\b|\b(?:password|aadhaa?r|otp|dob)\b(?!['"]?\s*[)'"]\s*\)?;?$)|\b(?:user|profile|formData)\s*[,)]|\.(?:email|phone|password|mobile)\b)/i);
  if (logged.length) add('fix', 'logged-data', 'Personal data is written to your logs', 'Logs get copied to hosting dashboards and error tools, and they outlive the account they describe.', 'Log an internal ID instead. Redact emails, phone numbers and request bodies before anything reaches a logger.', { dpdp: 'Act s.8(5), Rule 6: masking and access control', gdpr: 'Art. 5(1)(c) and Art. 32: minimisation and security', ccpa: '§1798.100(c) and (e): proportionate use, security' }, logged);

  const ticked = app.flatMap(f => [...f.code.matchAll(/<(?:input|Checkbox|Switch)\b[^>]*>/g)].filter(m => /defaultChecked(?!\s*=\s*\{?false)|\schecked(?=[\s/>])|checked\s*=\s*(?:"checked"|\{true\})/.test(m[0]) && /consent|marketing|newsletter|terms|privacy|agree|updates|promo|whatsapp/i.test(m[0] + f.code.slice(m.index + m[0].length, m.index + m[0].length + 160))).map(m => cite(f, f.code.slice(0, m.index).split('\n').length - 1)));
  if (ticked.length) add('fix', 'pre-ticked', 'The consent box is already ticked', 'Consent has to be something the person does. A box you ticked for them isn’t consent.', 'Start the box empty. Keep marketing separate from the terms, and let people sign up without it.', { dpdp: 'Act s.6(1): free, specific and a clear affirmative action', gdpr: 'Art. 4(11), Recital 32: pre-ticked boxes aren’t consent' }, ticked.slice(0, 4));

  const consent = /cookie-?consent|consent(?:Given|Status|State|Mode|Manager|Banner)|has_?consent|set_?consent|gtag\(\s*['"]consent['"]|cookiebot|onetrust|klaro|opt_out_capturing_by_default/i;
  if (trackers.length) {
    const ev = trackers.flatMap(t => t.at.slice(0, 2));
    if (!any(consent)) add('fix', 'tracking-first', `${names(trackers)} ${trackers.length === 1 ? 'loads' : 'load'} without asking`, 'I found the tracking code but no consent check anywhere in the app. It starts recording before the person has chosen.', 'Ask first, load trackers only after a yes, and make “no” as easy to choose as “yes”. Keep a visible way to change the answer.', { dpdp: 'Act s.6: consent before processing, and withdrawing must be as easy as giving it', gdpr: 'ePrivacy Art. 5(3), GDPR Art. 7: consent before non-essential tracking' }, ev);
    else add('ask', 'consent-order', `Does ${names(trackers)} wait for a yes?`, 'I found consent code and tracking code, but reading files can’t prove which runs first.', 'Open the site in a private window and check the network tab. Nothing should reach a tracker before you accept, or after you decline.', { dpdp: 'Act s.6: consent before processing', gdpr: 'ePrivacy Art. 5(3): consent before non-essential tracking' }, ev);
  }
  if (ads.length && !any(/do.?not.?sell|globalPrivacyControl|sec-gpc/i)) add('missing', 'ccpa-opt-out', 'There’s no “Do Not Sell or Share” choice', `${names(ads)} can count as sharing data for advertising in California. I found no opt-out link and nothing that reads the browser’s Global Privacy Control signal.`, 'Add the opt-out link, and switch ad pixels off when navigator.globalPrivacyControl is true.', { ccpa: '§1798.120 and §1798.135: right to opt out. Applies only above CCPA’s business thresholds' }, ads.flatMap(a => a.at.slice(0, 1)));

  if (personal && !policies.length) add('fix', 'no-notice', 'You collect personal data and have no privacy notice', `The code collects ${names(data).toLowerCase()}. I found no page telling people that.`, 'Publish a notice before you collect anything. The draft below lists what I found in your code, so start from that.', { dpdp: 'Act s.5, Rule 3: itemised notice in plain language', gdpr: 'Art. 13: information at collection', ccpa: '§1798.100(a), §1798.130: notice at collection' }, data.flatMap(d => d.at.slice(0, 1)).slice(0, 6));
  if (policies.length) {
    const hidden = recipients.filter(r => !r.inPolicy), unlisted = data.filter(d => !d.inPolicy && d.id !== 'password');
    if (hidden.length) add('fix', 'undisclosed-recipient', `Your privacy policy doesn’t mention ${names(hidden)}`, `Your code sends data to ${hidden.length === 1 ? 'a company' : `${hidden.length} companies`} your policy never names${hidden.some(h => h.kind === 'llm') ? ', including an LLM provider that may see what users type' : ''}.`, 'Add each one with what it receives and why, or remove it from the code.', { dpdp: 'Act s.5 and s.11: notice, and the right to know who data was shared with', gdpr: 'Art. 13(1)(e): recipients or categories of recipients', ccpa: '§1798.110: categories of third parties' }, hidden.flatMap(h => h.at.slice(0, 1)).slice(0, 8));
    if (unlisted.length) add('fix', 'undisclosed-data', `Your policy leaves out ${names(unlisted).toLowerCase()}`, 'The code collects it. The policy doesn’t say so.', 'List each item with the reason you need it. If you can’t give a reason, stop collecting it.', { dpdp: 'Act s.5, Rule 3: itemised description of personal data', gdpr: 'Art. 13 and Art. 5(1)(a): transparency', ccpa: '§1798.100(a): categories collected' }, unlisted.flatMap(d => d.at.slice(0, 1)).slice(0, 6));
    if (!/retain|retention|how long|delete[ds]? (?:after|within)|\d+\s+(?:days|months|years)/i.test(policy)) add('missing', 'retention', 'Your policy doesn’t say how long you keep data', '“As long as necessary” isn’t something a person can check.', 'Give a period for each type of data, then build the job that deletes it.', { dpdp: 'Act s.8(7), Rule 8: erase when the purpose is over', gdpr: 'Art. 13(2)(a): retention period', ccpa: '§1798.100(a)(3): retention period' });
    if (!/grievance|data protection officer|\bdpo\b|privacy@|contact us|@[\w-]+\.\w{2,}/i.test(policy)) add('missing', 'contact', 'Nobody is named to answer privacy questions', 'People need someone to write to, and India sets a limit of 90 days for answering a grievance.', 'Put a monitored address in the policy and say how quickly you reply.', { dpdp: 'Act s.8(9)–(10), Rules 9 and 14: contact and complaints within 90 days', gdpr: 'Art. 13(1)(a)–(b): contact details' });
  } else if (llms.length && personal) add('fix', 'undisclosed-llm', `Nobody is told their data goes to ${names(llms)}`, 'What people type into an LLM feature leaves your app. People often type more than you ask for.', 'Say so beside the input, name the provider, and strip fields the prompt doesn’t need.', { dpdp: 'Act s.5 and s.11: notice, and who data was shared with', gdpr: 'Art. 13(1)(e) and Art. 28: recipients and processor contracts' }, llms.flatMap(l => l.at.slice(0, 2)));

  if (llms.length && !personal && !policies.length) add('ask', 'llm-input', `Does anything personal reach ${names(llms)}?`, 'I found the LLM calls, but no form fields that collect personal data. Uploaded files, transcripts and chat messages can still contain it.', 'If people can type or upload freely, assume yes. Tell them which provider reads it and remove personal details before you send it.', { dpdp: 'Act s.5 and s.11: notice, and who data was shared with', gdpr: 'Art. 13(1)(e) and Art. 28: recipients and processor contracts' }, llms.flatMap(l => l.at.slice(0, 2)));
  if (personal) {
    const wipes = find(/on\s+delete\s+cascade|onDelete:\s*(?:['"]cascade['"]|Cascade)|(?:users?|accounts?|profiles?)\??\.delete(?:Many)?\(|\bdeleteUser\(|from\(\s*['"](?:users|accounts|profiles)['"]\s*\)\.delete\(/i);
    if (wipes.length) add('ask', 'one-year', 'Does deleting an account wipe everything at once?', 'GDPR expects erasure without undue delay. India’s rules also make you keep the personal data and processing logs for at least a year, even after someone deletes their account.', 'For users in India, close the account and block access straight away, move the required records somewhere locked down, and erase them after a year. Don’t use them for anything else. Ask a lawyer how to handle people covered by both laws.', { dpdp: 'Rule 8(3) and its first illustration: one-year minimum, then erase' }, wipes.slice(0, 4));
    const stored = recipients.some(r => r.kind === 'host') || tables.length || app.some(f => /\.prisma$/.test(f.path)) || any(/mongoose|drizzle-orm|sqlalchemy|createPool\(/);
    if (stored && !any(/delete_?(?:my_?)?(?:account|user|profile|data)|(?:account|user|profile)[_-]?delet|deleteUser|\/account\/delete|erase_?(?:user|data)|user\.delete\(/i)) add('missing', 'no-erasure', 'I couldn’t find a way to delete an account', 'People can ask you to erase their data. If nothing in the code does that, someone does it by hand, or nobody does.', 'Add “Delete my account”. It should close the account, then erase the profile, uploads and copies held by your vendors once no law requires you to keep them. India sets a one-year minimum.', { dpdp: 'Act s.12 and s.8(7), Rule 14: erasure on request. Rule 8(3): keep for one year first', gdpr: 'Art. 17: right to erasure', ccpa: '§1798.105: right to delete' });
    if (stored && !any(/export_?(?:my_?)?(?:data|account|profile)|download_?(?:my_?)?data|data_?export|\/account\/export/i)) add('missing', 'no-access', 'I couldn’t find a way to get a copy of your data', 'People can ask what you hold on them and who you shared it with.', 'Add a “Download my data” action that returns the profile as JSON or CSV, plus the list of companies you share with.', { dpdp: 'Act s.11, Rule 14: right to access', gdpr: 'Art. 15 and Art. 20: access and portability', ccpa: '§1798.110: right to know' });
  }
  const kids = find(/\b(?:students?|kids|parental|schools?|homework|classrooms?|pupils?|under[- ]?18|(?:your|for|my|their) (?:child|children))\b/i, f => /\.(tsx|jsx|html?|vue|svelte|astro|prisma|sql)$/i.test(f.path), 3);
  if (kids.length && personal) add('ask', 'children', 'Will anyone under 18 use this?', 'India treats everyone under 18 as a child. You need a parent’s verifiable consent, and you can’t track children or target ads at them.', 'If children can use it, add an age step and a parental consent flow, and keep trackers off those accounts.', { dpdp: 'Act s.9, Rule 10: verifiable parental consent, under 18', gdpr: 'Art. 8: parental consent under 13 to 16, by country', ccpa: '§1798.120(c): opt-in for under-16s' }, kids);
  const sensitive = data.filter(d => d.sensitive);
  if (sensitive.length) add('ask', 'sensitive', `Do you need ${names(sensitive).toLowerCase()}?`, 'This is the data that hurts people most when it leaks. GDPR bans processing some of it unless a specific exception applies.', 'Remove any field the product works without. For the rest, write down why you need it, restrict who can see it, and ask for it separately.', { dpdp: 'Act s.6(1): only data necessary for the stated purpose', gdpr: 'Art. 9 and Art. 5(1)(c): special categories, minimisation', ccpa: '§1798.121: limits on sensitive information' }, sensitive.flatMap(s => s.at.slice(0, 2)).slice(0, 6));

  const count = level => out.filter(f => f.level === level).length;
  return { files: src.length, laws, data, recipients, policies: policies.map(p => p.path), findings: out, counts: { fix: count('fix'), missing: count('missing'), ask: count('ask') } };
}

export function verdict(r) {
  if (!r.files) return ['Can’t tell', 'I found no code I can read.'];
  if (r.counts.fix) return ['Not yet', `${r.counts.fix} ${r.counts.fix === 1 ? 'thing in your code needs' : 'things in your code need'} fixing.`];
  if (r.counts.missing) return ['Nearly', `Nothing in the code looks wrong, but I couldn’t find ${r.counts.missing} ${r.counts.missing === 1 ? 'thing' : 'things'} the law expects.`];
  if (!r.data.length && !r.recipients.length) return ['Looks quiet', 'I found no personal data being collected or sent anywhere.'];
  return ['Maybe', 'I found nothing obvious. That’s different from a yes.'];
}

/* For Cursor, Claude Code or any coding agent. The scan supplies evidence; the agent reads the code and does the work. */
export function fixPrompt(r) {
  const list = r.findings.filter(f => f.level !== 'ask').map((f, i) => `${i + 1}. ${f.title}\n   Why: ${f.why}\n   Do: ${f.fix}\n   Law: ${f.laws.map(l => `${LAWS[l.law].name} ${l.ref}`).join('; ')}${f.evidence.length ? `\n   Seen at: ${f.evidence.map(e => `${e.path}:${e.line}`).join(', ')}` : '\n   Not found anywhere in the scan. Check whether it exists under another name before building it.'}`);
  const ask = r.findings.filter(f => f.level === 'ask').map(f => `- ${f.title} ${f.fix}`);
  return [`Fix the privacy problems below in this codebase. A rule-based scan found them, so confirm each one in the code before you change anything, and tell me if one is wrong.`, '', ...list, ...(ask.length ? ['', 'Ask me about these before you change them:', ...ask] : []), '',
    'Rules:', '- Work through them in order and keep each change small enough to review.', '- Don’t invent company names, addresses, retention periods or legal claims. Leave a clearly marked TODO.', '- Never print a secret. If one was exposed, tell me to rotate it.', '- Declining consent must work as well as accepting it. Add a test showing that no tracker loads before consent or after a refusal.', '- Deleting an account must also cover uploaded files, rows in related tables and copies held by vendors. India requires a one-year minimum for personal data and processing logs (Rule 8(3)), so ask me which retention rule to apply before you write a hard delete.', '- Finish with a list of what you changed, what you couldn’t verify and what a lawyer should read.'].join('\n');
}

/* A first draft of the notice. Everything the code can't show is left as a TODO. */
export function draftNotice(r) {
  const today = r.laws.includes('dpdp');
  return ['# Privacy notice (draft)', '', '> Built from a code scan. Fill in every TODO and have a lawyer read it before you publish.', '', 'TODO: company name and address run TODO: product name.', '',
    '## What we collect and why', '', ...(r.data.length ? ['| Data | Why we need it | How long we keep it |', '|---|---|---|', ...r.data.map(d => `| ${d.name} | TODO | TODO |`)] : ['TODO: the scan found no personal data fields.']), '',
    '## Who receives it', '', ...(r.recipients.length ? ['| Company | What it does for us | What it receives |', '|---|---|---|', ...r.recipients.map(x => `| ${x.name} | ${x.does[0].toUpperCase() + x.does.slice(1)} | TODO |`)] : ['TODO: the scan found no outside companies.']), '',
    '## Your choices', '', '- Withdraw consent: TODO link. It’s as easy as giving it.', '- Get a copy of your data, correct it or delete it: TODO link.', '- Ask a question or raise a complaint: TODO email. We reply within TODO days.', ...(today ? ['- If we don’t resolve it, you can complain to the Data Protection Board of India: TODO link.'] : []), ...(r.laws.includes('gdpr') ? ['- In the EU or UK, you can also complain to your data protection authority.', '', '## Our legal basis', '', 'TODO: consent, contract or legitimate interest for each purpose above.', '', '## Transfers outside your country', '', 'TODO: where each company above stores data, and the safeguard used.'] : []), '', 'Last updated: TODO'].join('\n');
}
