// The JavaScript port must agree with the original PyTorch model.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NanoLLM, candidates } from '../nano-llm/model.js';

const read = path => readFileSync(new URL(path, import.meta.url));
const weights = read('../nano-llm/weights.bin');
const model = new NanoLLM(JSON.parse(read('../nano-llm/model.json')), weights.buffer.slice(weights.byteOffset, weights.byteOffset + weights.length));
const reference = JSON.parse(read('../tools/nano-llm-reference.json'));

for (const { prompt, logits, exact, greedy } of reference) {
  test(`matches PyTorch after ${JSON.stringify(prompt)}`, () => {
    const mine = model.read(model.encode(prompt)).logits;
    const worst = Math.max(...logits.map((v, i) => Math.abs(v - mine[i])));
    assert.ok(worst < 0.15, `largest logit difference ${worst}`);
    // On the same 8-bit weights the port should be exact, up to float rounding.
    const port = Math.max(...exact.map((v, i) => Math.abs(v - mine[i])));
    assert.ok(port < 0.001, `largest difference on equal weights ${port}`);

    const ids = model.encode(prompt);
    const { cache, logits: first } = model.read(ids);
    let next = first;
    for (let i = 0; i < 40; i++) {
      const id = candidates(next, 0)[0].id;
      ids.push(id);
      next = model.step(id, cache);
    }
    assert.equal(model.decode(ids), greedy);
  });
}
