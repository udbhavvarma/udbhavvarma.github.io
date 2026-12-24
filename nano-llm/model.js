/* Inference for Nano LLM in plain JavaScript: a port of nano-llm-from-scratch (PyTorch).
   Character tokens, 4 pre-norm blocks, RoPE, RMSNorm, SwiGLU, tied output head, KV cache.
   Weights are int8 with one scale per row; see tools/README.md. */

export async function loadModel(base = '.') {
  const [meta, buffer] = await Promise.all([
    fetch(`${base}/model.json`).then(ok).then(r => r.json()),
    fetch(`${base}/weights.bin`).then(ok).then(r => r.arrayBuffer()),
  ]);
  return new NanoLLM(meta, buffer);
}
function ok(response) {
  if (!response.ok) throw new Error(`Could not load the model (${response.status}).`);
  return response;
}

export class NanoLLM {
  constructor(meta, buffer) {
    this.meta = meta;
    Object.assign(this, meta.config);
    this.headDim = this.n_embd / this.n_heads;
    this.vocab = meta.vocab;
    this.ids = new Map(meta.vocab.map((ch, i) => [ch, i]));
    this.w = {};
    for (const t of meta.tensors) {
      const out = new Float32Array(t.rows * t.cols);
      if (t.type === 'f32') out.set(new Float32Array(buffer, t.offset, out.length));
      else {
        const scales = new Float32Array(buffer, t.scales, t.rows);
        const q = new Int8Array(buffer, t.offset, out.length);
        for (let r = 0, i = 0; r < t.rows; r++) for (let c = 0; c < t.cols; c++, i++) out[i] = q[i] * scales[r];
      }
      this.w[t.name] = out;
    }
    this.hidden = meta.tensors.find(t => t.name === 'blocks.0.mlp.w_gate.weight').rows;
    const half = this.headDim / 2;
    this.cos = new Float32Array(this.max_seq_len * half);
    this.sin = new Float32Array(this.max_seq_len * half);
    for (let p = 0; p < this.max_seq_len; p++) for (let i = 0; i < half; i++) {
      const angle = p / 10000 ** (2 * i / this.headDim);
      this.cos[p * half + i] = Math.cos(angle);
      this.sin[p * half + i] = Math.sin(angle);
    }
  }

  encode(text) { return [...text].filter(ch => this.ids.has(ch)).map(ch => this.ids.get(ch)); }
  decode(ids) { return ids.map(i => this.vocab[i]).join(''); }

  newCache() {
    return {
      length: 0,
      k: Array.from({ length: this.n_layers }, () => new Float32Array(this.max_seq_len * this.n_embd)),
      v: Array.from({ length: this.n_layers }, () => new Float32Array(this.max_seq_len * this.n_embd)),
    };
  }

  /* Runs one token at position cache.length and returns the logits for the next one. */
  step(id, cache) {
    const { n_embd: D, n_heads: H, headDim, hidden, w } = this;
    const pos = cache.length;
    if (pos >= this.max_seq_len) throw new RangeError('The context window is full.');
    let x = w['lm_head.weight'].slice(id * D, id * D + D);
    for (let l = 0; l < this.n_layers; l++) {
      const p = `blocks.${l}.`;
      const qkv = matvec(w[p + 'attn.c_attn.weight'], this.norm(x, w[p + 'ln_1.weight']), 3 * D);
      const q = qkv.subarray(0, D);
      const k = qkv.subarray(D, 2 * D);
      this.rotate(q, pos); this.rotate(k, pos);
      const K = cache.k[l], V = cache.v[l];
      K.set(k, pos * D); V.set(qkv.subarray(2 * D), pos * D);
      const mixed = new Float32Array(D);
      const scores = new Float32Array(pos + 1);
      for (let h = 0; h < H; h++) {
        const o = h * headDim;
        for (let t = 0; t <= pos; t++) {
          let dot = 0;
          for (let i = 0, a = t * D + o; i < headDim; i++) dot += q[o + i] * K[a + i];
          scores[t] = dot / Math.sqrt(headDim);
        }
        softmax(scores);
        for (let t = 0; t <= pos; t++) for (let i = 0, a = t * D + o, s = scores[t]; i < headDim; i++) mixed[o + i] += s * V[a + i];
      }
      add(x, matvec(w[p + 'attn.c_proj.weight'], mixed, D));
      const n = this.norm(x, w[p + 'ln_2.weight']);
      const gate = matvec(w[p + 'mlp.w_gate.weight'], n, hidden);
      const up = matvec(w[p + 'mlp.w_up.weight'], n, hidden);
      for (let i = 0; i < hidden; i++) up[i] *= gate[i] / (1 + Math.exp(-gate[i]));
      add(x, matvec(w[p + 'mlp.w_down.weight'], up, D));
    }
    cache.length = pos + 1;
    return matvec(w['lm_head.weight'], this.norm(x, w['ln_f.weight']), this.vocab_size);
  }

  /* Reads a whole sequence. Without a cache, every new character costs one of these. */
  read(ids, cache = this.newCache()) {
    let logits;
    for (const id of ids) logits = this.step(id, cache);
    return { logits, cache };
  }

  norm(x, weight) {
    let sum = 0;
    for (const v of x) sum += v * v;
    const s = 1 / Math.sqrt(sum / x.length + this.norm_eps);
    return x.map((v, i) => v * s * weight[i]);
  }

  rotate(v, pos) {
    const half = this.headDim / 2;
    for (let h = 0; h < this.n_heads; h++) for (let i = 0; i < half; i++) {
      const a = h * this.headDim + 2 * i, c = this.cos[pos * half + i], s = this.sin[pos * half + i];
      const re = v[a], im = v[a + 1];
      v[a] = re * c - im * s;
      v[a + 1] = re * s + im * c;
    }
  }
}

export function softmax(a) {
  let max = -Infinity, sum = 0;
  for (const v of a) if (v > max) max = v;
  for (let i = 0; i < a.length; i++) sum += (a[i] = Math.exp(a[i] - max));
  for (let i = 0; i < a.length; i++) a[i] /= sum;
  return a;
}

/* Next-character probabilities, most likely first. Temperature 0 always takes the top one. */
export function candidates(logits, temperature = 1) {
  const probs = softmax(Float32Array.from(logits, v => v / Math.max(temperature, 1e-3)));
  return Array.from(probs, (p, id) => ({ id, p })).sort((a, b) => b.p - a.p);
}

export function sample(ranked, random = Math.random, topK = 40) {
  const pool = ranked.slice(0, topK);
  let r = random() * pool.reduce((sum, c) => sum + c.p, 0);
  for (const c of pool) if ((r -= c.p) <= 0) return c.id;
  return pool[0].id;
}

function matvec(m, x, rows) {
  const cols = x.length, out = new Float32Array(rows);
  for (let r = 0, i = 0; r < rows; r++) {
    let sum = 0;
    for (let c = 0; c < cols; c++) sum += m[i++] * x[c];
    out[r] = sum;
  }
  return out;
}
function add(a, b) { for (let i = 0; i < a.length; i++) a[i] += b[i]; }
