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

## The language tax

```sh
npm install --ignore-scripts udhr gpt-tokenizer cldr-core world-atlas world-countries topojson-client d3-geo@3 @lenml/tokenizer-llama3 @lenml/tokenizer-deepseek_v3 @lenml/tokenizer-gemma3 @lenml/tokenizer-qwen3
pip install tiktoken tokenizers
python tools/measure-language-tax.py node_modules measured.json
node tools/build-language-tax.mjs node_modules measured.json language-tax/data.json
```

Run the install in a folder outside this one. The counts for the three GPT tokenizers were checked against `gpt-tokenizer`, a separate implementation, and matched in all 522 translations.

## Tests

```sh
node --test tests/*.test.mjs
```

They compare the browser model with PyTorch, and check the numbers quoted on the site against the data.
