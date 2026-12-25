// Rules behind the demos. Run everything with: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rankDecisions, collectDraft, fitJpeg, pickupReadiness } from '../demos/demos.js';
import { incomeBite, margin, MODELS } from '../language-tax/language-tax.js';
import { allowedHarm, claims, price, quantile, testsNeeded, world, worstRate } from '../insure-ai/risk.js';
import { decide, guessColumns, parseTable, parseXlsx, range, toCsv } from '../good-enough/core.js';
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

test('insure an AI: evidence bounds match the exact binomial values', () => {
  assert.ok(Math.abs(quantile(.975) - 1.959964) < 1e-5);
  assert.ok(Math.abs(worstRate(100, 0) - (1 - .05 ** (1 / 100))) < 1e-9);
  assert.ok(Math.abs(worstRate(100, 2) - .061619) < 1e-5);
  assert.equal(worstRate(10, 10), 1);
  for (const [harm, check] of [[1000, 3], [10000, 3], [2500, 20]]) {
    const n = testsNeeded(harm, check);
    assert.ok(allowedHarm(n, 0, check) >= harm && allowedHarm(n - 1, 0, check) < harm);
  }
});

test('insure an AI: sharing luck keeps the average and fattens the tail as the formula says', () => {
  const w = world(), cdf = x => { let s = x, t = x; for (let i = 1; i < 60; i++) s += t *= x * x / (2 * i + 1); return .5 + s * Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI); };
  let last = 0;
  for (const share of [0, .15, .3, .45, .6]) {
    const p = price(claims(w, share));
    assert.ok(Math.abs(p.mean - 30) < 1, `mean ${p.mean}`);
    assert.ok(p.worst > last && p.premium > 30000); last = p.worst;
    if (share) {
      const expected = 1000 * cdf((quantile(.03) + Math.sqrt(share) * quantile(.9975)) / Math.sqrt(1 - share));
      assert.ok(Math.abs(p.worst - expected) < 50, `${share}: ${p.worst} against ${expected}`);
    }
  }
});

test('good enough: reads quoted CSV, pasted cells and semicolon files', () => {
  assert.deepEqual(parseTable('\uFEFFa,b\r\n"x, ""y""\nz",2\r\n\r\n,3'), [['a', 'b'], ['x, "y"\nz', '2'], ['', '3']]);
  assert.deepEqual(parseTable('a\tb\n1, 2\t3'), [['a', 'b'], ['1, 2', '3']]);
  assert.deepEqual(parseTable('a;b\n1,5;2'), [['a', 'b'], ['1,5', '2']]);
  const out = toCsv([['=1+1', '-5', 'a"b', '@x']]);
  assert.equal(out, `\uFEFF'=1+1,-5,"a""b",'@x`);
  assert.deepEqual(guessColumns(['Email', 'Language', 'AI sent it to']), { output: 2, group: 1 });
});

test('good enough: reads an Excel file, with gaps, line breaks and dates', async () => {
  const file = readFileSync(new URL('./fixtures/sheet.xlsx', import.meta.url));
  const rows = await parseXlsx(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
  assert.deepEqual(rows, [['Invoice', 'AI total', 'Due', 'Note'], ['A & <B>\nline 2', '100.5', '2026-03-09', ''], ['C', '7', '', 'late']]);
});

test('good enough: the answer follows the range, not the raw rate', () => {
  const costs = { mistakeCost: 10, checkCost: .5 };
  assert.equal(decide({ checked: 20, wrong: 0, ...costs }).call, 'unsure');
  assert.equal(decide({ checked: 60, wrong: 0, ...costs }).call, 'run');
  assert.equal(decide({ checked: 60, wrong: 10, ...costs }).call, 'check');
  const early = decide({ checked: 20, wrong: 0, ...costs });
  assert.ok(range(20 + early.more, 0)[1] <= .05);
  assert.equal(Math.round(range(20, 0)[1] * 100), 14);
});

test('homepage: every inline script parses', async () => {
  const { Script } = await import('node:vm');
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const scripts = [...page.matchAll(/<script(?![^>]*\b(?:src=|json|module))[^>]*>([\s\S]*?)<\/script>/g)];
  assert.ok(scripts.length >= 2);
  for (const [, code] of scripts) assert.doesNotThrow(() => new Script(code));
});
