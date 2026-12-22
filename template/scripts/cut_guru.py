# Cut panels from a white-background sticker sheet into transparent PNGs (800x800, body at the bottom edge).
# usage: python3 -I cut_guru.py <sheet.png> <outdir> [grid=3] [panels=1:jempol,5:kedip,7:hati]   (panels numbered left-right, top-bottom)
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sheet = Image.open(sys.argv[1]).convert('RGB'); out = sys.argv[2]
grid = int(sys.argv[3]) if len(sys.argv) > 3 else 3
panels = [(int(n) - 1, name) for n, name in (p.split(':') for p in (sys.argv[4] if len(sys.argv) > 4 else '1:jempol,5:kedip,7:hati').split(','))]
if not 1 <= grid <= min(sheet.size) or sheet.width != sheet.height or sheet.width % grid:
    sys.exit('Gunakan lembar persegi dan ukuran grid yang valid')
if len({name for _, name in panels}) != len(panels):
    sys.exit('Nama ekspresi tidak boleh duplikat')
for idx, name in panels:
    if not 0 <= idx < grid * grid or not name.replace('-', '').isalnum():
        sys.exit('Nomor panel atau nama ekspresi tidak valid')
    if (Path(out) / f'{name}.png').exists():
        sys.exit(f'{name}.png sudah ada. Gunakan folder baru.')
Path(out).mkdir(parents=True, exist_ok=True)
W = sheet.width // grid
for idx, name in panels:
    r, c = divmod(idx, grid)
    p = sheet.crop((c * W, r * W, (c + 1) * W, (r + 1) * W))
    f = p.copy()
    for seed in [(0, 0), (W - 1, 0), (0, W - 1), (W - 1, W - 1), (W // 2, 0), (0, W // 2), (W - 1, W // 2)]:
        if f.getpixel(seed) != (255, 0, 255):
            ImageDraw.floodfill(f, seed, (255, 0, 255), thresh=40)
    bg = np.all(np.array(f) == (255, 0, 255), axis=2)
    a = np.array(p).astype(float)
    # soft edge: near the background, alpha follows how far the pixel is from white (removes the white halo)
    near = np.array(Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
    soft = np.clip((255 - a.min(axis=2)) / 60, 0, 1)
    alpha = np.where(bg, 0, np.where(near, soft, 1))
    # un-mix white from edge pixels so they keep their own colour
    al = np.maximum(alpha, 1e-3)[..., None]
    rgb = np.clip((a - 255 * (1 - al)) / al, 0, 255)
    im = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8))
    rows = (np.array(im.getchannel('A')) > 30).sum(1)
    body = np.flatnonzero(rows > W * 0.28)
    if not body.size:
        sys.exit(f'Panel {idx + 1} kosong atau siluet terlalu sempit')
    bottom = int(body[-1]) + 1
    im = im.crop((0, 0, W, bottom))
    k = 800 / W
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    canvas = Image.new('RGBA', (800, 800))
    canvas.alpha_composite(im, (400 - im.width // 2, 800 - im.height))
    with (Path(out) / f'{name}.png').open('xb') as dest:
        canvas.save(dest, format='PNG', optimize=True)
    print(name, 'bbox', canvas.getchannel('A').getbbox())
