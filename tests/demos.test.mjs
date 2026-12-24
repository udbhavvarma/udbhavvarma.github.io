// Rules behind the demos. Run everything with: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rankDecisions, collectDraft, fitJpeg, pickupReadiness } from '../demos/demos.js';
import { incomeBite, margin, MODELS } from '../language-tax/language-tax.js';
import { kappa, pickRound } from '../judge/judge.js';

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
    assert.equal(round.length, 8);
    assert.equal(round.filter(r => r.verdict === 'pass').length, 4);
    assert.equal(new Set(round.map(r => `${r.store}/${r.chat}`)).size, 8);
  }
});

test('kappa', () => {
  const pairs = (...list) => list.map(([you, judge]) => ({ you, judge }));
  assert.equal(kappa(pairs(['pass', 'pass'], ['fail', 'fail'])), 1);
  assert.equal(kappa(pairs(['pass', 'pass'], ['pass', 'fail'], ['fail', 'pass'], ['fail', 'fail'])), 0);
  assert.equal(kappa(pairs(['pass', 'pass'])), null);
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
