# install.py <folder of received pictures> <site>
import sys, json
from pathlib import Path
from PIL import Image
src, site = map(Path, sys.argv[1:])
dest = site/'public/scene-lowpoly'; dest.mkdir(exist_ok=True)
for f in src.glob('*.png'): Image.open(f).save(dest/(f.stem+'.webp'), lossless=True, quality=100, method=5)
m = json.loads((src/'scene.json').read_text())
rows = lambda at: ',\n'.join(f'  {json.dumps(n)}: {json.dumps(v)}' for n, v in at.items())
(site/'src/scene-lowpoly.json').write_text('{\n'+',\n'.join(f' "{s}": {{ "at": {{\n{rows(m[s]["at"])}\n }} }}' for s in ('wide','tall'))+f',\n "parts": {{\n{rows(m["parts"])}\n }}\n}}\n', newline='\n')
print(sum(f.stat().st_size for f in dest.glob('*'))//1024, 'KB'); print(m['parts'])
