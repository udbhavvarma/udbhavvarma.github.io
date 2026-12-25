// Rules behind the demos. Run everything with: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rankDecisions, collectDraft, fitJpeg, gate, gradeJudge, pickRound, pickupReadiness, wilson } from '../demos/demos.js';
import { incomeBite, margin, MODELS } from '../language-tax/language-tax.js';

const json = name => JSON.parse(readFileSync(new URL(`../demos/data/${name}.json`, import.meta.url)));

test('site copy matches the sample reports', () => {
  const stores = ['ethnic-wear', 'electronics', 'grocery'].map(slug => json(`drizzle-${slug}`));
  assert.equal(stores.reduce((n, s) => n + s.chats.length, 0), 150);
  const at = stores[0].checks.findIndex(c => c.question.includes('pincode'));
  const asked = stores[0].chats.map(c => c.verdicts[at]?.[0]).filter(v => v && v !== 'na');
  assert.deepEqual([asked.length, asked.filter(v => v === 'fail').length], [13, 13]);
  const aux = json('auxiliaire');
  assert.deepEqual([aux.decisions.length, Object.keys(aux.meetings).length], [42, 6]);
});

test('every suggested Auxiliaire question finds its decision', () => {
  const { decisions, meetings } = json('auxiliaire');
  const top = q => rankDecisions(q, decisions, meetings)[0]?.statement ?? '';
  assert.match(top('Why did we switch to a free trial?'), /free trial/i);
  assert.match(top('Why not open a kitchen in Whitefield?'), /Whitefield/);
  assert.match(top('What did we decide about steel boxes?'), /steel/i);
  assert.equal(rankDecisions('quantum chromodynamics', decisions, meetings).length, 0);
});

test('drafts leave out codes, passwords and files', () => {
  const field = (name, type = 'text') => ({ name, type, value: 'x' });
  assert.deepEqual(collectDraft([field('address'), field('otp'), field('login', 'password'), field('scan', 'file'), field('captcha_text')]), { address: 'x' });
});

test('photo fitting finds the highest quality under the limit', async () => {
  const encode = async q => ({ size: Math.round(q * 1000) });
  assert.equal((await fitJpeg(encode, 734)).percent, 73);
  assert.equal((await fitJpeg(encode, 5000)).percent, 100);
  assert.equal((await fitJpeg(encode, 100)).fits, false);
});

test('a parcel is only released to someone the courier can verify', () => {
  const base = { collectorConfirmed: true, recipientAvailable: false, courierAcceptsDelegate: false, permissionStatus: 'active' };
  assert.equal(pickupReadiness(base), 'waiting_for_otp');
  assert.equal(pickupReadiness({ ...base, courierAcceptsDelegate: true }), 'alternate_route');
  assert.equal(pickupReadiness({ ...base, courierAcceptsDelegate: true, permissionStatus: 'revoked' }), 'revoked');
});

test('judge rounds are balanced and never repeat a chat', () => {
  const pool = json('judge');
  for (let i = 0; i < 300; i++) {
    const round = pickRound(pool);
    assert.equal(round.length, 10);
    assert.equal(round.filter(r => r.verdict === 'pass').length, 5);
    assert.equal(new Set(round.map(r => `${r.store}/${r.chat}`)).size, 10);
  }
});

test('language tax: figures quoted on the site match the data', () => {
  const data = JSON.parse(readFileSync(new URL('../language-tax/data.json', import.meta.url)));
  const at = key => data.tokenizers.indexOf(key);
  const people = key => data.countries.filter(c => c.tax[at(key)] >= 2).reduce((s, c) => s + c.pop, 0);
  assert.equal(MODELS.length, 7);
  assert.ok(Object.keys(data.languages).length > 470);
  assert.equal((people('gpt4') / 1000).toFixed(1), '4.2');
  assert.ok(data.languages.eng.tax.every(t => t === 1));
  assert.ok(data.languages.mya.tax[at('gpt4o')] >= 4);
  for (const key of ['deepseek', 'qwen3']) assert.ok(data.languages.cmn_hans.tax[at(key)] < 1);
  for (const c of data.countries) for (const [code] of c.langs) assert.ok(data.languages[code], `${c.id} ${code}`);
});

test('language tax: margin and income', () => {
  const base = { tax: 1, gdp: 50, usGdp: 100, price: 10, usage: 2, rate: 2, local: false };
  assert.equal(margin(base), .6);
  assert.equal(margin({ ...base, tax: 5 }), -1);
  assert.equal(margin({ ...base, local: true }), .2);
  assert.equal(incomeBite(2, 50, 100), 4);
});

test('homepage: every inline script parses', async () => {
  const { Script } = await import('node:vm');
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const scripts = [...page.matchAll(/<script(?![^>]*\b(?:src=|json|module))[^>]*>([\s\S]*?)<\/script>/g)];
  assert.ok(scripts.length >= 2);
  for (const [, code] of scripts) assert.doesNotThrow(() => new Script(code));
});

test('drizzle: the gate answers only when the whole interval clears the limit', () => {
  assert.deepEqual(wilson(13, 13).map(v => +v.toFixed(3)), [.772, 1]);
  assert.equal(gate(13, 13, .1).call, 'hold');
  assert.equal(gate(0, 13, .1).call, 'unsure');
  const { needed } = gate(0, 13, .1);
  assert.equal(needed, 35);
  assert.equal(gate(0, needed, .1).call, 'ship');
  assert.equal(gate(0, needed - 1, .1).call, 'unsure');
});

test('drizzle: judge grades are weighted to the full set', () => {
  const pairs = (ff, fp, pf, pp) => [[ff, 'fail', 'fail'], [fp, 'fail', 'pass'], [pf, 'pass', 'fail'], [pp, 'pass', 'pass']].flatMap(([n, judge, you]) => Array.from({ length: n }, () => ({ judge, you })));
  const perfect = gradeJudge(pairs(5, 0, 0, 5), 20, 80);
  assert.equal(perfect.rate, .2); assert.ok(Math.abs(perfect.kappa - 1) < 1e-12);
  const mixed = gradeJudge(pairs(4, 1, 1, 4), 20, 80);
  assert.ok(Math.abs(mixed.rate - .32) < 1e-12);
  // observed .8, chance .2*.32 + .8*.68
  assert.ok(Math.abs(mixed.kappa - (.8 - .608) / .392) < 1e-12);
  assert.ok(mixed.low < mixed.rate && mixed.high > mixed.rate);
});

test('is this legal: the copy here matches what its page needs', () => {
  for (const file of ['index.html', 'style.css', 'app.js', 'sample.js', 'core/scan.js', 'core/catalogue.js']) assert.ok(readFileSync(new URL(`../is-this-legal/${file}`, import.meta.url)).length);
});
