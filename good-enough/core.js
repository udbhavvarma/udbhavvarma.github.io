/* Reading files, choosing a sample and judging the result for /good-enough/. No page code here, so it can be tested. */
import { worstRate } from '../insure-ai/risk.js';

/* CSV, or cells pasted from a spreadsheet. */
export function parseTable(text) {
  text = text.replace(/^\uFEFF/, '');
  const count = { '\t': 0, ',': 0, ';': 0 };
  let quoted = false;
  for (const c of text) { if (c === '"') quoted = !quoted; else if (!quoted && c === '\n') { if (count['\t'] + count[','] + count[';']) break; } else if (!quoted && c in count) count[c]++; }
  const mark = count['\t'] ? '\t' : count[';'] > count[','] ? ';' : ',';
  const rows = []; let row = [], cell = ''; quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"' && !cell) quoted = true;
    else if (c === mark) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return tidy(rows);
}
const tidy = rows => {
  rows = rows.map(r => r.map(c => String(c ?? '').trim())).filter(r => r.some(Boolean));
  const width = rows.reduce((m, r) => Math.max(m, r.length), 0);
  return rows.map(r => Array.from({ length: width }, (_, i) => r[i] ?? ''));
};

/* First sheet of an .xlsx file. An xlsx is a zip of XML files. */
export async function parseXlsx(buffer) {
  const view = new DataView(buffer), bytes = new Uint8Array(buffer), utf = new TextDecoder();
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not a zip');
  const files = new Map();
  for (let i = 0, at = view.getUint32(end + 16, true); i < view.getUint16(end + 10, true); i++) {
    const nameSize = view.getUint16(at + 28, true);
    files.set(utf.decode(bytes.subarray(at + 46, at + 46 + nameSize)), { method: view.getUint16(at + 10, true), size: view.getUint32(at + 20, true), at: view.getUint32(at + 42, true) });
    at += 46 + nameSize + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  const read = async name => {
    const f = files.get(name); if (!f) return '';
    const start = f.at + 30 + view.getUint16(f.at + 26, true) + view.getUint16(f.at + 28, true);
    const blob = new Blob([bytes.subarray(start, start + f.size)]);
    return f.method ? new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : blob.text();
  };
  const plain = s => s.replace(/&#x([\da-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const texts = xml => plain([...xml.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => m[1]).join(''));
  const shared = [...(await read('xl/sharedStrings.xml')).matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>|<si\s*\/>/g)].map(m => texts(m[1] ?? ''));
  /* Excel stores a date as a day count, and only the cell's style says that it is a date. */
  const styles = await read('xl/styles.xml');
  const custom = new Map([...styles.matchAll(/<numFmt\s[^>]*>/g)].map(([m]) => [m.match(/numFmtId="(\d+)"/)?.[1], /[ymd]/i.test(plain(m.match(/formatCode="([^"]*)"/)?.[1] ?? '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''))]));
  const dated = [...(styles.match(/<cellXfs[\s\S]*?<\/cellXfs>/)?.[0] ?? '').matchAll(/<xf\s[^>]*>/g)].map(([m]) => { const f = m.match(/numFmtId="(\d+)"/)?.[1]; return custom.get(f) ?? (+f >= 14 && +f <= 17 || +f === 22); });
  const book = await read('xl/workbook.xml'), epoch = /date1904="(1|true)"/.test(book) ? 24107 : 25569;
  const date = v => { const d = new Date(Math.round((+v - epoch) * 86400) * 1000); return Number.isNaN(+d) ? v : d.toISOString().slice(0, +v % 1 ? 16 : 10).replace('T', ' '); };
  const id = book.match(/<sheet\s[^>]*?r:id="([^"]+)"/)?.[1];
  const link = [...(await read('xl/_rels/workbook.xml.rels')).matchAll(/<Relationship\s[^>]*>/g)].map(m => m[0]).find(r => r.includes(`Id="${id}"`));
  const target = link?.match(/Target="([^"]+)"/)?.[1] ?? 'worksheets/sheet1.xml';
  const sheet = await read(target.startsWith('/') ? target.slice(1) : `xl/${target}`);
  const rows = [];
  for (const [, body] of sheet.matchAll(/<row(?:\s[^>]*)?>([\s\S]*?)<\/row>/g)) {
    const row = [];
    for (const [, attrs, inner = ''] of body.matchAll(/<c((?:\s[^>]*?)?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const letters = attrs.match(/\sr="([A-Z]+)/)?.[1];
      const col = letters ? [...letters].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1 : row.length;
      const type = attrs.match(/\st="(\w+)"/)?.[1], v = inner.match(/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/)?.[1] ?? '';
      row[col] = type === 's' ? shared[+v] ?? '' : type === 'inlineStr' ? texts(inner) : type === 'b' ? (v === '1' ? 'TRUE' : 'FALSE') : v && (!type || type === 'n') && dated[+(attrs.match(/\ss="(\d+)"/)?.[1] ?? 0)] ? date(v) : plain(v);
    }
    rows.push(Array.from(row, c => c ?? ''));
  }
  return tidy(rows);
}

export function guessColumns(headers) {
  const find = (...patterns) => { for (const p of patterns) { const i = headers.findIndex(h => p.test(h)); if (i >= 0) return i; } return -1; };
  const output = find(/\b(ai|bot|model|llm|gpt|assistant|agent)\b/i, /output|answer|response|reply|result|prediction|summary|category|generated/i);
  const group = find(/^(language|channel|region|country|type|segment|source|team|department|market)$/i);
  return { output: output < 0 ? headers.length - 1 : output, group: group === output ? -1 : group };
}

export function shuffle(list, random = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* 90% range for the true mistake rate: 5% chance of being below it and 5% of being above. */
export const range = (checked, wrong) => checked ? [1 - worstRate(checked, checked - wrong), worstRate(checked, wrong)] : [0, 1];

export function decide({ checked, wrong, mistakeCost, checkCost }) {
  const limit = Math.min(1, checkCost / mistakeCost), [low, high] = range(checked, wrong);
  const call = high <= limit ? 'run' : low > limit ? 'check' : 'unsure';
  let more = null;
  if (call === 'unsure' && checked) {
    /* If mistakes keep turning up at the same rate, how many checks until the range clears the limit? */
    for (let n = checked + 5; n <= 20000; n = Math.ceil(n * 1.05)) {
      const k = Math.round(wrong / checked * n), [l, h] = range(n, k);
      if (h <= limit || l > limit) { more = n - checked; break; }
    }
  }
  return { call, limit, low, high, rate: checked ? wrong / checked : 0, more };
}

export function median(list) { const a = [...list].sort((x, y) => x - y), m = a.length >> 1; return a.length ? a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2 : 0; }

export function toCsv(rows) {
  /* A leading apostrophe stops spreadsheets from running text as a formula. */
  const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v) && !/^[+-]?[\d.,]+%?$/.test(v)) v = `'${v}`; return /[",\n\r;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  return '\uFEFF' + rows.map(r => r.map(cell).join(',')).join('\r\n');
}
