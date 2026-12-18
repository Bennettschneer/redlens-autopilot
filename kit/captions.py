"""Word-by-word captions as transparent PNGs: python3 captions.py words.json out_dir total_frames [--y 0.16] [--key "w1,w2"]
Chunks of up to 3 words (break at punctuation). Spoken words are white with a dark outline, the current word pops,
key words get a red rounded box. Earlier words in the chunk stay visible."""
import json, os, re, sys
from PIL import Image, ImageDraw, ImageFont
args = sys.argv[1:]
words, out, total = json.load(open(args[0])), args[1], int(args[2])
Y = float(args[args.index('--y') + 1]) if '--y' in args else 0.16
STYLE = args[args.index('--style') + 1] if '--style' in args else 'toon'
KEY = set(k.strip().lower() for k in (args[args.index('--key') + 1].split(',') if '--key' in args else []))
W, H = 1080, 1920
os.makedirs(out, exist_ok=True)
FONT = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
chunks, cur = [], []
for i, w in enumerate(words):
    cur.append(i)
    if re.search(r'[.?!,;:]$', w['w']) or len(cur) == 3 or (len(cur) == 2 and len(w['w']) > 9): chunks.append(cur); cur = []
if cur: chunks.append(cur)
clean = lambda s: re.sub(r'[^\w\'-]', '', s).lower()
blank = Image.new('RGBA', (W, H), (0, 0, 0, 0)); cache = {}
def render(ci, upto, pop):
    if STYLE == 'kf': return render_kf(ci, upto, pop)
    key = (ci, upto, round(pop, 2))
    if key in cache: return cache[key]
    ids = [i for i in chunks[ci] if i <= upto]
    size = 92
    while True:
        f = ImageFont.truetype(FONT, size); sp = size * 0.28
        ws = [f.getlength(words[i]['w']) for i in ids]; tw = sum(ws) + sp * (len(ids) - 1)
        if tw < W - 110 or size < 50: break
        size -= 4
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    x = (W - tw) / 2; y = H * Y
    for i, wd in zip(ids, ws):
        txt = words[i]['w']; is_cur = i == upto; s = 1 + (0.12 * pop if is_cur else 0)
        ff = ImageFont.truetype(FONT, int(size * s)) if s != 1 else f; ww = ff.getlength(txt); cx = x + wd / 2
        bx0, by0 = cx - ww / 2, y - (size * s - size) / 2
        if clean(txt) in KEY:
            d.rounded_rectangle([bx0 - 16, by0 - 6, bx0 + ww + 16, by0 + size * s * 1.12], radius=18, fill=(216, 38, 43, 255))
        d.text((bx0, by0), txt, font=ff, fill=(255, 255, 255, 255), stroke_width=max(5, int(size * 0.09)), stroke_fill=(24, 16, 20, 255))
        x += wd + sp
    cache[key] = im; return im

FB = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'; FR = '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'
def render_kf(ci, upto, pop):
    """Keyframes-ad captions: spoken words gray, current word bold white, key words in a blue selection box with round handles."""
    key = ('kf', ci, upto, round(pop, 2))
    if key in cache: return cache[key]
    ids = [i for i in chunks[ci] if i <= upto]; size = 86
    while True:
        fb, fr = ImageFont.truetype(FB, size), ImageFont.truetype(FR, size); sp = size * 0.3
        ws = [(fb if i == upto else fr).getlength(words[i]['w']) for i in ids]; tw = sum(ws) + sp * (len(ids) - 1)
        if tw < W - 120 or size < 50: break
        size -= 4
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); x = (W - tw) / 2; y = H * Y
    for i, wd in zip(ids, ws):
        txt = words[i]['w']; cur = i == upto; f = fb if cur else fr
        if clean(txt) in KEY:
            x0, y0, x1, y1 = x - 10, y - 4, x + wd + 10, y + size * 1.18
            d.rectangle([x0, y0, x1, y1], fill=(47, 128, 255, 80), outline=(47, 128, 255, 255), width=3)
            for hx, hy in [(x0, y0), (x1, y1)]: d.ellipse([hx - 9, hy - 9, hx + 9, hy + 9], fill=(47, 128, 255, 255))
        col = (255, 255, 255, 255) if cur else (150, 152, 158, 255)
        dy = -int(6 * pop) if cur else 0
        d.text((x, y + dy), txt, font=f, fill=col, stroke_width=4, stroke_fill=(8, 9, 12, 200))
        x += wd + sp
    cache[key] = im; return im

last = None; prev = None
for fr in range(total):
    t = fr / 30; idx = max([i for i, w in enumerate(words) if w['s'] <= t + 0.03], default=-1)
    path = os.path.join(out, f'c_{fr:05d}.png')
    if idx < 0 or t > words[-1]['e'] + 0.6: img, k = blank, 'blank'
    else:
        ci = next(c for c, ch in enumerate(chunks) if idx in ch); pop = max(0.0, 1 - (t - words[idx]['s']) / 0.12)
        img, k = render(ci, idx, pop), (ci, idx, round(pop, 2))
    if os.path.exists(path): os.remove(path)
    if k == last and prev: os.link(prev, path)
    else: img.save(path, compress_level=1)
    last, prev = k, path
print('captions', total, 'frames,', len(chunks), 'chunks')
