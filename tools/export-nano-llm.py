"""Export the Nano LLM checkpoint for the browser: int8 weights, one scale per row.

Run from the nano-llm-from-scratch project, with its requirements installed:
    python <portfolio>/tools/export-nano-llm.py <portfolio>/nano-llm [checkpoint.pt]
Also writes reference logits from the original PyTorch model to tools/nano-llm-reference.json,
which tests/nano-llm.test.mjs compares with the JavaScript port.
"""
import json
import math
import sys
from pathlib import Path

import torch

sys.path.insert(0, str(Path.cwd()))
from src.model.transformer import CausalLM  # noqa: E402
from src.model.config import ModelConfig  # noqa: E402
from src.tokenizer.char_tokenizer import CharacterTokenizer  # noqa: E402

out = Path(sys.argv[1])
ckpt = torch.load(sys.argv[2] if len(sys.argv) > 2 else "checkpoints/model_final.pt", map_location="cpu", weights_only=True)
cfg = ModelConfig(**ckpt["config"])
model = CausalLM(cfg)
model.load_state_dict(ckpt["model_state_dict"])
model.eval()
tok = CharacterTokenizer.load("checkpoints/tokenizer_char.json")

blob, tensors = bytearray(), []
for name, p in model.state_dict().items():
    if name == "tok_embeddings.weight":  # tied to lm_head
        continue
    p = p.float()
    if p.ndim == 1:
        blob += b"\0" * (-len(blob) % 4)
        tensors.append(dict(name=name, type="f32", rows=1, cols=p.numel(), offset=len(blob)))
        blob += p.numpy().astype("<f4").tobytes()
        continue
    scale = p.abs().amax(dim=1).clamp(min=1e-12) / 127
    q = torch.round(p / scale[:, None]).clamp(-127, 127).to(torch.int8)
    blob += b"\0" * (-len(blob) % 4)
    entry = dict(name=name, type="i8", rows=p.shape[0], cols=p.shape[1], scales=len(blob))
    blob += scale.numpy().astype("<f4").tobytes()
    entry["offset"] = len(blob)
    blob += q.numpy().tobytes()
    tensors.append(entry)

keys = ("vocab_size", "max_seq_len", "n_layers", "n_heads", "n_embd", "norm_eps")
params = sum(p.numel() for p in model.parameters())
(out / "weights.bin").write_bytes(blob)
(out / "model.json").write_text(json.dumps(
    dict(config={k: getattr(cfg, k) for k in keys}, params=params, vocab=tok.chars, tensors=tensors), ensure_ascii=False))

# The same PyTorch model on the rounded weights. Rounding can flip a near-tie, so greedy text is compared
# with this one, and logits with both.
rounded = CausalLM(cfg)
rounded.load_state_dict(ckpt["model_state_dict"])
rounded.eval()
with torch.no_grad():
    for p in rounded.parameters():
        if p.ndim == 2:
            scale = p.abs().amax(dim=1, keepdim=True).clamp(min=1e-12) / 127
            p.copy_(torch.round(p / scale).clamp(-127, 127) * scale)

reference = []
with torch.no_grad():
    for prompt in ("ROMEO:\nWhat light", "First Citizen:\n", "To be, or not to be"):
        ids = tok.encode(prompt)
        logits = model(torch.tensor([ids]))[0][0, -1]
        exact = rounded(torch.tensor([ids]))[0][0, -1]
        greedy = list(ids)
        for _ in range(40):
            greedy.append(int(rounded(torch.tensor([greedy]))[0][0, -1].argmax()))
        reference.append(dict(prompt=prompt, logits=[round(v, 5) for v in logits.tolist()], exact=[round(v, 5) for v in exact.tolist()], greedy=tok.decode(greedy)))
(Path(__file__).parent / "nano-llm-reference.json").write_text(json.dumps(reference))

print("config", ckpt["config"])
print("params", params, "bytes", len(blob))
print("history", str(ckpt.get("history"))[-600:], {k: v for k, v in ckpt.items() if k not in ("model_state_dict", "config", "history") and not isinstance(v, dict)})
# Held-out loss on the last 10% of the text, for full-precision weights.
text = Path("data/tinyshakespeare.txt").read_text()
data = torch.tensor(tok.encode(text[int(len(text) * 0.9):]))
T = cfg.max_seq_len
with torch.no_grad():
    losses = [model(data[i:i + T][None], targets=data[i + 1:i + T + 1][None])[1].item() for i in range(0, len(data) - T - 1, T)][:200]
print("held-out loss", sum(losses) / len(losses), "perplexity", math.exp(sum(losses) / len(losses)))
