# run.py <site> <work> <name> <triangles> [render only]
import sys, json, subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageChops
site, work, name, count = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3], sys.argv[4]
here = Path(__file__).parent
room = name in ('wide', 'tall')
pics = [Image.open(site/f'public/scene/{name}-{l}.webp') for l in ('day', 'night')]
size = pics[0].size
if name == 'wide': pics = [p.resize((size[0]//2, size[1]//2), Image.LANCZOS) for p in pics]
w, h = pics[0].size
bands = []
for p in pics:
    if room: bands += p.convert('RGB').split()
    else:
        a = p.getchannel('A')
        bands += [ImageChops.multiply(b, a) for b in p.convert('RGB').split()]
if not room: bands += [a, a, a]   # three times, so outlines matter most
raw = bytearray(w*h*len(bands))
for i, b in enumerate(bands): raw[i::len(bands)] = b.tobytes()
(work/f'{name}.raw').write_bytes(raw)
subprocess.run(['node', str(here/'mesh.mjs'), str(work/f'{name}.raw'), str(work/f'{name}.json'), str(w), str(h), str(len(bands)), count], check=True)
tris = json.loads((work/f'{name}.json').read_text())
final = size if room else (w*2, h*2)
S = final[0]*2/w
dest = site/'public/scene-lowpoly'; dest.mkdir(exist_ok=True)
for k, light in enumerate(('day', 'night')):
    im = Image.new('RGB', (final[0]*2, final[1]*2)); d = ImageDraw.Draw(im)
    mask = None if room else Image.new('L', im.size); m = mask and ImageDraw.Draw(mask)
    for t in tris:
        c = t[6+k*3:9+k*3]; al = 255
        if not room:
            al = t[12]
            if al < 8: continue
            c = [min(255, v*255/al) for v in c]
        pt = [(t[i]*S, t[i+1]*S) for i in (0, 2, 4)]; c = tuple(round(v) for v in c)
        d.polygon(pt, fill=c, outline=c)
        if m and al > 118: m.polygon(pt, fill=255, outline=255)
    if mask: im.putalpha(mask)
    im.resize(final, Image.LANCZOS).save(dest/f'{name}-{light}.webp', quality=90, method=4)
