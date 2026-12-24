"""How many tokens the Universal Declaration of Human Rights takes in each language, per tokenizer.

    python tools/measure-language-tax.py <node_modules> <measured.json>

Needs tiktoken and tokenizers. See tools/README.md for the npm packages that hold the data.
Text is normalised to NFC first: some translations store accents separately, which more than doubled
the Vietnamese count.
"""
import json,re,subprocess,sys,html,unicodedata
from pathlib import Path
import tiktoken
from tiktoken.load import load_tiktoken_bpe
from tokenizers import Tokenizer
R=Path(sys.argv[1]);out=Path(sys.argv[2]);L=R/'@lenml'
P50=r"""'(?:[sdmt]|ll|ve|re)| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+"""
CL=r"""'(?i:[sdmt]|ll|ve|re)|[^\r\n\p{L}\p{N}]?+\p{L}++|\p{N}{1,3}+| ?[^\s\p{L}\p{N}]++[\r\n]*+|\s++$|\s*[\r\n]|\s+(?!\S)|\s"""
O2="|".join([r"""[^\r\n\p{L}\p{N}]?[\p{Lu}\p{Lt}\p{Lm}\p{Lo}\p{M}]*[\p{Ll}\p{Lm}\p{Lo}\p{M}]+(?i:'s|'t|'re|'ve|'m|'ll|'d)?""",r"""[^\r\n\p{L}\p{N}]?[\p{Lu}\p{Lt}\p{Lm}\p{Lo}\p{M}]+[\p{Ll}\p{Lm}\p{Lo}\p{M}]*(?i:'s|'t|'re|'ve|'m|'ll|'d)?""",r"""\p{N}{1,3}""",r""" ?[^\s\p{L}\p{N}]+[\r\n/]*""",r"""\s*[\r\n]+""",r"""\s+(?!\S)""",r"""\s+"""])
def tk(n,p): 
    e=tiktoken.Encoding(n,pat_str=p,mergeable_ranks=load_tiktoken_bpe(str(R/f'gpt-tokenizer/data/{n}.tiktoken')),special_tokens={});return lambda t:len(e.encode_ordinary(t))
def hf(n):
    e=Tokenizer.from_file(str(L/n/'models/tokenizer.json')).compile();return lambda t:len(e.encode(t,add_special_tokens=False).ids)
T={'gpt2':tk('r50k_base',P50),'gpt4':tk('cl100k_base',CL),'gpt4o':tk('o200k_base',O2),'llama3':hf('tokenizer-llama3'),'gemma3':hf('tokenizer-gemma3'),'qwen3':hf('tokenizer-qwen3'),'deepseek':hf('tokenizer-deepseek_v3')}
info=json.loads(subprocess.check_output(['node','--input-type=module','-e',f"import {{udhr}} from '{(R/'udhr/index.js').resolve()}';process.stdout.write(JSON.stringify(udhr))"]))
def articles(code):
    h=(R/f'udhr/declaration/{code}.html').read_text()
    a={}
    for i,b in re.findall(r'<article data-number="(\d+)">(.*?)</article>',h,re.S):
        paras=[re.sub(r'\s+',' ',unicodedata.normalize('NFC',html.unescape(re.sub(r'<[^>]+>','',p)))).strip() for p in re.findall(r'<(?:p|li)[^>]*>(.*?)</(?:p|li)>',b,re.S)]
        a[int(i)]='\n'.join(p for p in paras if p)
    return a
eng=articles('eng');rows=[]
for d in info:
    if d['stage']<4 or not (R/f"udhr/declaration/{d['code']}.html").exists(): continue
    a={k:v for k,v in articles(d['code']).items() if v and k in eng}
    # Compare like with like: only the articles this translation has, against the same ones in English.
    if len(a)<28 or 1 not in a: rows.append(dict(d,skip=len(a)));continue
    t='\n'.join(a[k] for k in sorted(a));e='\n'.join(eng[k] for k in sorted(a))
    rows.append(dict(d,articles=len(a),chars=len(t),echars=len(e),tax={k:round(f(t)/f(e),4) for k,f in T.items()},n={k:f(a[1]) for k,f in T.items()},art1=a[1]))
out.write_text(json.dumps(rows,ensure_ascii=False))
print(sum('tax' in r for r in rows),'languages measured')
