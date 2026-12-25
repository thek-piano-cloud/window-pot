"""dist/og.json 을 읽어 페이지마다 1200x630 미리보기 그림을 만든다. pip install pillow"""
import json, os, pathlib, sys
from PIL import Image, ImageDraw, ImageFont
root = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(os.environ.get('OUT_DIR') or root / 'dist')
F = lambda w, s: ImageFont.truetype(str(root / 'fonts' / f'GothicA1-{w}.ttf'), s)
INK, WALL, SUN, SKY, WHITE = '#17251C', '#DCE3DC', '#FFD84A', '#BFD9E6', '#F6F8F3'
def wrap(d, t, f, w):
    lines, cur = [], ''
    for x in t.split(' '):
        n = (cur + ' ' + x).strip()
        if d.textlength(n, font=f) > w and cur: lines.append(cur); cur = x
        else: cur = n
    return lines + [cur]
(out / 'og').mkdir(exist_ok=True)
items = json.loads((out / 'og.json').read_text('utf8'))
for it in items:
    im = Image.new('RGB', (1200, 630), WALL); d = ImageDraw.Draw(im)
    d.rectangle((760, 0, 1200, 520), fill=SKY); d.ellipse((965, 60, 1075, 170), fill=SUN)
    d.polygon([(760, 400), (850, 400), (850, 250), (1080, 250), (1080, 430), (1200, 430), (1200, 520), (760, 520)], fill='#8A8F88')
    for y in range(280, 510, 46):
        for x in range(872, 1070, 42): d.rectangle((x, y, x + 20, y + 22), fill='#747A73')
    d.rectangle((972, 0, 988, 520), fill=WHITE); d.rectangle((744, 0, 760, 520), fill=WHITE); d.rectangle((728, 520, 1200, 544), fill=WHITE)
    size = 82
    while True:
        f = F('ExtraBold', size); ls = wrap(d, it['title'], f, 630)
        if (len(ls) <= 3 and max(d.textlength(l, font=f) for l in ls) <= 630) or size < 44: break
        size -= 4
    y = 120
    for l in ls: d.text((70, y), l, font=f, fill=INK); y += int(size * 1.26)
    if it['line']:
        g = F('Medium', 36)
        for l in wrap(d, it['line'], g, 630): d.text((70, y + 24), l, font=g, fill=INK); y += 50
    d.text((70, 536), '창이 고른 화분', font=F('ExtraBold', 32), fill=INK)
    d.text((300, 540), '출처: GenRank.com', font=F('Medium', 28), fill=INK)
    im.save(out / 'og' / it['file'], optimize=True)
(out / 'og.json').unlink()
print('미리보기 그림', len(items))
