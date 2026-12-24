/* Joins measured token counts to countries and draws the map. See tools/README.md.
   node tools/build-language-tax.mjs <node_modules> <measured.json> <out.json> */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const [, , modules, measured, out] = process.argv;
const require = createRequire(path.resolve(modules, 'x.js'));
const { geoEqualEarth, geoPath } = require('d3-geo');
const { feature } = require('topojson-client');
const territories = require('cldr-core/supplemental/territoryInfo.json').supplemental.territoryInfo;
const world = require('world-atlas/countries-110m.json');
const names = require('world-countries');

const rows = JSON.parse(fs.readFileSync(measured)).filter(r => r.tax);
const tokenizers = Object.keys(rows[0].tax);
const byCode = new Map(rows.map(r => [r.code, r]));
const byTag = new Map();
for (const r of rows) {
  const old = byTag.get(r.bcp47);
  if (!old || r.code === r.iso6393) byTag.set(r.bcp47, r);
}
// CLDR's language tags, where the Declaration uses another code. Arabic varieties are mapped to written Standard Arabic.
const alias = { pt: 'por_PT', de: 'deu_1996', ar: 'arb', arz: 'arb', apc: 'arb', arq: 'arb', ary: 'arb', apd: 'arb', aeb: 'arb', ha: 'hau_NG', sr: 'srp_cyrl', sr_Latn: 'srp_latn', ms: 'mly_latn', uz: 'uzn_latn', uz_Cyrl: 'uzn_cyrl', az: 'azj_latn', el: 'ell_monotonic', no: 'nob', sq: 'als', tk: 'tuk_latn', ug: 'uig_arab', zh_Hant: 'cmn_hant', zh: 'cmn_hans', ro: 'ron_2006', mn: 'khk', bs: 'bos_latn', fil: 'tgl', pa_Arab: 'pnb', yue_Hans: 'yue', nan_Hant: 'nan', ff: 'fuf', ku: 'kmr', ckb: 'ckb', ak: 'aka_akuapem', tw: 'aka_asante', ny: 'nya_chinyanja', qu: 'quz', ay: 'ayr', gn: 'gug', et: 'est', lv: 'lav', sw: 'swh', mg: 'plt', ne: 'nep', ja: 'jpn', la: 'lat', ti: 'tir', ln: 'lin' };
const find = (tag, country) => byCode.get(country === 'BR' && tag === 'pt' ? 'por_BR' : alias[tag]) ?? byTag.get(tag) ?? null;

const shapes = new Map();
const collection = feature(world, world.objects.countries);
const land = { type: 'FeatureCollection', features: collection.features.filter(f => f.properties.name !== 'Antarctica') };
const projection = geoEqualEarth().fitSize([1000, 480], land);
const draw = geoPath(projection).digits(1);
const iso = new Map(names.map(c => [c.ccn3, c]));
const extra = [];
for (const f of land.features) {
  const c = iso.get(f.id);
  if (c) shapes.set(c.cca2, draw(f)); else extra.push(draw(f));
}

const countries = [], used = new Set();
for (const [code, t] of Object.entries(territories)) {
  const c = names.find(n => n.cca2 === code);
  if (!c || !t.languagePopulation) continue;
  const population = +t._population;
  let covered = 0, all = 0;
  const share = new Map();
  for (const [tag, l] of Object.entries(t.languagePopulation)) {
    const p = +l._populationPercent; all += p;
    const r = find(tag, code);
    if (!r) continue;
    covered += p; share.set(r.code, (share.get(r.code) ?? 0) + p);
  }
  if (!all || covered / all < .5 || population < 1e5) continue;
  const top = [...share].sort((a, b) => b[1] - a[1]);
  const kept = top.filter(([, p]) => p / covered >= .005);
  kept.forEach(([k]) => used.add(k));
  const tax = tokenizers.map(k => +(top.reduce((s, [r, p]) => s + p * byCode.get(r).tax[k], 0) / covered).toFixed(3));
  countries.push({ id: code, name: c.name.common, pop: Math.round(population / 1e4) / 100, gdp: Math.round(+t._gdp / population), cover: Math.round(covered / all * 100), tax, langs: kept.slice(0, 6).map(([k, p]) => [k, +Math.min(100, p).toFixed(1)]) });
}
const languages = Object.fromEntries(rows.filter(r => used.has(r.code) || (!/^\d/.test(r.code) && r.bcp47 !== 'und')).map(r => [r.code, { name: r.name, tag: r.bcp47, rtl: r.direction === 'rtl' || undefined, tax: tokenizers.map(k => +r.tax[k].toFixed(2)), n: tokenizers.map(k => r.n[k]), text: r.art1 }]));
fs.writeFileSync(out, JSON.stringify({ tokenizers, countries, languages, shapes: Object.fromEntries(shapes), extra }));
console.log('countries', countries.length, 'pop', countries.reduce((s, c) => s + c.pop, 0).toFixed(0), 'languages', Object.keys(languages).length, 'KB', (fs.statSync(out).size / 1024).toFixed(0));
const drawnButGrey = [...shapes.keys()].filter(k => !countries.some(c => c.id === k)); console.log('no data:', drawnButGrey.join(' '), '| undrawn shapes', extra.length);
console.log('aliases missing', Object.entries(alias).filter(([, v]) => !byCode.has(v)).map(e => e.join('>')).join(' '));
for (const t of tokenizers) { const i = tokenizers.indexOf(t); const over = countries.filter(c => c.tax[i] >= 2); console.log(t, 'countries ≥2x', over.length, 'people M', over.reduce((s, c) => s + c.pop, 0).toFixed(0), 'median lang', Object.values(languages).map(l => l.tax[i]).sort((a, b) => a - b)[Math.floor(Object.keys(languages).length / 2)]); }
for (const id of ['IN', 'MM', 'US', 'CN', 'ET', 'NG', 'JP', 'BR', 'PK', 'ID', 'LA']) { const c = countries.find(c => c.id === id); console.log(id, c && JSON.stringify([c.pop, c.gdp, c.cover, c.tax, c.langs])); }
