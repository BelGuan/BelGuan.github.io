"""Turns meadow.ppm into a picture, adds the small friends, and draws the 32x32 icons.
python icons.py <meadow.ppm> <site>/public/desktop"""
import sys
from PIL import Image, ImageDraw
src, out = sys.argv[1:3]
K, W, G, D = '#1b1722', '#ffffff', '#c9c4bc', '#827c76'

def icon(name, draw):
    im = Image.new('RGBA', (32, 32)); draw(ImageDraw.Draw(im)); im.save(f'{out}/{name}.png'); return im

def page(d, x=6, y=2, w=20, h=28, fold=6):
    d.polygon([(x, y), (x+w-fold, y), (x+w, y+fold), (x+w, y+h), (x, y+h)], W, K)
    d.polygon([(x+w-fold, y), (x+w-fold, y+fold), (x+w, y+fold)], G, K)

def about(d):                       # a notepad with a smile on it
    d.rectangle((5, 5, 27, 30), D); d.rectangle((4, 4, 26, 29), W, K)
    d.rectangle((5, 5, 25, 9), '#3f7fd0')
    for x in range(6, 26, 4): d.rectangle((x, 2, x+1, 6), G, K)
    d.ellipse((8, 12, 22, 26), '#ffd257', K)
    d.rectangle((12, 16, 12, 18), K); d.rectangle((18, 16, 18, 18), K)
    d.line([(11, 21), (13, 23), (17, 23), (19, 21)], K)

def experience(d):                  # briefcase
    d.rectangle((11, 5, 20, 10), None, K); d.rectangle((12, 6, 19, 10), None, '#8a5a34')
    d.rectangle((3, 10, 29, 27), D); d.rectangle((2, 9, 28, 26), '#b5763f', K)
    d.line((3, 10, 27, 10), '#e0a869'); d.line((3, 10, 3, 25), '#e0a869'); d.line((3, 25, 27, 25), '#7d4d28')
    d.line((3, 17, 27, 17), '#7d4d28'); d.rectangle((13, 15, 17, 20), '#ffd257', K)

def folder(d, body='#ffd257', lit='#fff0ab', dark='#c08f2c'):
    d.polygon([(2, 8), (4, 5), (12, 5), (14, 8), (28, 8), (28, 27), (2, 27)], dark, K)
    d.rectangle((2, 11, 28, 27), body, K); d.line((3, 12, 27, 12), lit); d.line((3, 12, 3, 26), lit); d.line((4, 26, 27, 26), dark)
    d.line((3, 28, 29, 28), D); d.line((29, 11, 29, 28), D)

def sketch(d):                      # sketchbook and pencil, with a tulip on the cover
    d.rectangle((5, 4, 25, 29), D); d.rectangle((4, 3, 24, 28), '#f6ead2', K)
    d.rectangle((5, 4, 7, 27), '#c8463c'); d.line((8, 4, 8, 27), K)
    d.polygon([(12, 9), (14, 11), (16, 8), (18, 11), (20, 9), (20, 15), (18, 17), (14, 17), (12, 15)], '#e5607a', K)
    d.line((16, 18, 16, 24), '#3c8a35'); d.line((14, 21, 15, 23), '#3c8a35'); d.line((18, 20, 17, 22), '#3c8a35')
    d.polygon([(27, 8), (30, 11), (21, 26), (17, 29), (18, 24)], '#ffb23e', K)
    d.line((19, 25, 18, 28), W); d.point((17, 29), K); d.polygon([(27, 8), (30, 11), (28, 13), (25, 11)], '#e59a9c', K)

def resume(d):
    page(d)
    d.rectangle((9, 6, 14, 12), '#8fc0ee', K); d.rectangle((11, 8, 12, 9), '#7a4a30'); d.rectangle((10, 10, 13, 11), '#c8463c')
    for y, e in ((10, 22), (15, 23), (18, 21), (21, 23), (24, 18)): d.line((17 if y == 10 else 9, y, e, y), '#3b5fa8')

def prompt(d):
    d.rectangle((2, 5, 30, 28), D); d.rectangle((1, 4, 29, 27), G, K)
    d.rectangle((2, 5, 28, 8), '#1c4f9c'); d.rectangle((25, 6, 27, 7), G)
    d.rectangle((3, 10, 27, 25), K)
    d.line([(6, 13), (9, 16), (6, 19)], W, 1); d.line([(7, 13), (10, 16), (7, 19)], W, 1); d.line((13, 20, 18, 20), W); d.line((13, 19, 18, 19), W)

def book(c, lit, dark):
    def f(d):
        d.polygon([(6, 5), (9, 2), (27, 2), (27, 25), (24, 29), (6, 29)], dark, K)
        d.polygon([(7, 26), (24, 26), (26, 24), (26, 26), (24, 28), (7, 28)], W)
        d.line((8, 27, 24, 27), G); d.rectangle((6, 5, 24, 26), c, K); d.line((7, 6, 23, 6), lit); d.line((9, 7, 9, 25), dark)
    return f

def arrow(d):                       # "this takes you somewhere else"
    d.rectangle((0, 21, 10, 31), W, K)
    d.line((3, 28, 7, 24), K); d.line((3, 27, 6, 24), K); d.line((4, 24, 8, 24), K); d.line((8, 24, 8, 28), K); d.line((7, 25, 7, 27), K)

def github(d):
    book('#2f7a55', '#6fb98f', '#1c4d36')(d)
    d.line([(15, 12), (12, 15), (15, 18)], W); d.line([(14, 12), (11, 15), (14, 18)], W); d.line([(18, 12), (21, 15), (18, 18)], W); d.line([(19, 12), (22, 15), (19, 18)], W)
    arrow(d)

def linkedin(d):
    book('#b23a4a', '#e58a90', '#6e1f2e')(d)
    d.rectangle((14, 10, 18, 14), W); d.polygon([(11, 20), (13, 16), (19, 16), (21, 20)], W)
    arrow(d)

def email(d):
    d.rectangle((3, 8, 30, 26), D); d.rectangle((2, 7, 29, 25), '#fff6e0', K)
    d.line([(3, 8), (15, 17), (16, 17), (28, 8)], K); d.line((3, 24, 11, 16), G); d.line((28, 24, 20, 16), G)
    d.polygon([(13, 13), (15, 15), (16, 15), (18, 13), (19, 14), (19, 16), (16, 20), (15, 20), (12, 16), (12, 14)], '#d4493f', K)
    arrow(d)

def credits(d):                     # a photo
    d.rectangle((5, 5, 28, 29), D); d.rectangle((4, 3, 27, 28), W, K)
    d.rectangle((7, 6, 24, 21), '#7fb4ec', K); d.polygon([(8, 20), (12, 15), (17, 18), (23, 14), (23, 20)], '#5aa527'); d.rectangle((19, 8, 21, 10), '#ffd257')

def shroom(d):                      # start
    d.rectangle((11, 17, 20, 28), '#fff0d2', K); d.rectangle((18, 18, 19, 27), '#d9bf98')
    d.rectangle((13, 21, 13, 23), K); d.rectangle((17, 21, 17, 23), K)
    d.polygon([(2, 16), (4, 10), (9, 5), (15, 3), (17, 3), (23, 5), (28, 10), (30, 16), (28, 19), (4, 19)], '#dc3f35', K)
    d.line((5, 18, 27, 18), '#93231f'); d.line((8, 7, 13, 5), '#ff9a86')
    for b in ((6, 11, 10, 15), (14, 7, 19, 12), (23, 11, 26, 15)): d.rectangle(b, W)

def off(d):
    d.rectangle((3, 4, 29, 25), D); d.rectangle((2, 3, 28, 24), G, K); d.rectangle((5, 6, 25, 20), '#1c3f86', K)
    d.rectangle((10, 25, 20, 27), G, K); d.rectangle((6, 27, 24, 29), G, K)
    d.ellipse((10, 8, 20, 18), '#ffe08a'); d.ellipse((13, 7, 22, 16), '#1c3f86')

icons = {n: icon(n, f) for n, f in dict(about_me=about, experience=experience, projects=folder, sketchbook=sketch, resume=resume, prompt=prompt, github=github, linkedin=linkedin, email=email, credits=credits, start=shroom, leave=off).items()}

im = Image.open(src).convert('RGB')
d = ImageDraw.Draw(im)
def sprite(rows, x, y, colours):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch in colours: im.putpixel((x+i, y+j), tuple(int(colours[ch][k:k+2], 16) for k in (1, 3, 5)))
BUNNY = ['.ww....ww.', '.wp....wp.', '.wp....wp.', '.ww....ww.', '..wwwwww..', '.wwwwwwww.', '.wkwwwwkw.', '.wwwppwww.', '.wwwwwwwws', '..wwwwwws.', '.wwwwwwwws', '.wwwwwwwws', '.wwwwwwwws', '..sssssss.']
FROG = ['...rrrrrr...', '.rrwwrrrwrr.', 'rrrwwrrrrrrr', 'rrrrrrwwrrrr', '.dddddddddd.', '.gWkggggWkg.', '.gWkggggWkg.', 'gggggggggggg', 'gpgkkkkkkgpg', '.gggggggggg.', '..gglllggg..', '.gglllllggg.', '.ggg.gg.ggg.']
sprite(FROG, 452, 194, {'r': '#dc3f35', 'w': '#fff6e6', 'd': '#8f2a26', 'g': '#4f9b3c', 'W': '#ffffff', 'k': '#1b1722', 'p': '#f29a9a', 'l': '#cfe79a'})
sprite(BUNNY, 472, 193, {'w': '#fffaf2', 'p': '#f2a6b0', 'k': '#1b1722', 's': '#b9c6cc'})
im.quantize(128, dither=0).save(f'{out}/meadow.png', optimize=True)
# A sheet to look at
s = Image.new('RGB', (12*100, 100), '#4a94d8')
for i, k in enumerate(icons.values()):
    k = k.resize((96, 96), 0); s.paste(k, (i*100, 2), k)
s.save(src + '.sheet.png'); im.resize((1280, 800), 0).save(src + '.big.png')
