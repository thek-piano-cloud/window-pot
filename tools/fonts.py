"""Gothic A1(OFL)에서 한글 2,350자와 기본 라틴만 남겨 웹폰트를 만든다. 한 번만 돌리면 된다. pip install fonttools brotli"""
import pathlib
from fontTools import subset
d = pathlib.Path(__file__).resolve().parent.parent / 'fonts'
ks = ''.join(bytes([a, b]).decode('euc-kr') for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF))
text = ks + ''.join(map(chr, range(32, 127))) + '·…‘’“”°~→℃×–½'
for w, o in (('Medium', 'g5'), ('ExtraBold', 'g8')):
    subset.main([str(d / f'GothicA1-{w}.ttf'), f'--text={text}', '--flavor=woff2', '--layout-features=kern', f'--output-file={d / (o + ".woff2")}'])
    print(o, (d / f'{o}.woff2').stat().st_size)
