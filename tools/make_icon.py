"""Draws app.ico: a lime skewed tile with black "RR" on a dark square, like the selected tab of the program."""
import os

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'source', 'RobRunHelper', 'app.ico')
BIG = 1024


def draw(small):
    im = Image.new('RGBA', (BIG, BIG), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, BIG - 1, BIG - 1), 150, fill=(23, 21, 20, 255))
    m = 60 if small else 96  # the tile fills more of a small icon
    k = 92                   # half of the skew
    d.polygon([(m + 2 * k, m + 60), (BIG - m, m + 60), (BIG - m - 2 * k, BIG - m - 60), (m, BIG - m - 60)], fill=(197, 251, 49, 255))
    font = ImageFont.truetype(r'C:\Windows\Fonts\bahnschrift.ttf', 640 if small else 590)
    font.set_variation_by_axes([700, 75])
    text = Image.new('L', (BIG * 2, BIG), 0)
    td = ImageDraw.Draw(text)
    x0, y0, x1, y1 = td.textbbox((0, 0), 'RR', font=font)
    td.text((BIG - (x0 + x1) / 2, BIG / 2 - (y0 + y1) / 2), 'RR', font=font, fill=255)
    text = text.transform(text.size, Image.Transform.AFFINE, (1, .22, -.22 * BIG / 2, 0, 1, 0), Image.Resampling.BICUBIC)
    text = text.crop((BIG // 2, 0, BIG // 2 + BIG, BIG))
    im.paste((23, 21, 20, 255), (0, 0), text)
    return im


sizes = [256, 64, 48, 40, 32, 24, 20, 16]
frames = [draw(s <= 40).resize((s, s), Image.Resampling.LANCZOS) for s in sizes]
frames[0].save(OUT, format='ICO', sizes=[(s, s) for s in sizes], append_images=frames[1:])
print('saved', os.path.normpath(OUT), os.path.getsize(OUT))
