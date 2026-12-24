# Demo data and model

The portfolio is static. These scripts copy real output from the product repositories into it, so the demos never call a server.

## Drizzle, Auxiliaire and Judge the Judge

```sh
python3 tools/build-demo-data.py ../drizzle ../auxiliaire
```

Writes `demos/data/`. The stores, teams and conversations are the fictional samples in those repositories. Verdicts, reasons, decisions and transcript lines are copied without edits.

## Nano LLM

From the `nano-llm-from-scratch` project, with its requirements installed:

```sh
python -m src.train.train --max-steps 5000 --max-seq-len 256 --batch-size 16 --lr 1e-3 --eval-interval 1000 --checkpoint-dir /tmp/nano
python <portfolio>/tools/export-nano-llm.py <portfolio>/nano-llm /tmp/nano/model_final.pt
```

The exporter stores the weights as 8-bit integers and saves the original model's answers to `tools/nano-llm-reference.json`. The site uses this longer training run, not the shorter checkpoint committed in that project.

## Tests

```sh
node --test tests/*.test.mjs
```

They compare the browser model with PyTorch, and check the numbers quoted on the site against the data.
