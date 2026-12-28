"""python books.py <folder> <site>: puts the opening link books (art-styles/book.js) on the site"""
import sys
from PIL import Image
for n in ('github', 'linkedin', 'email'):
    Image.open(f'{sys.argv[1]}/open-{n}-night.png').save(f'{sys.argv[2]}/public/scene-lowpoly/open-{n}.webp', lossless=True, quality=100, method=6)
