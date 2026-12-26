from PIL import Image, ImageDraw, ImageFilter, ImageFont
import os, math

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'dist', 'taptap-platform', 'materials')
os.makedirs(OUT, exist_ok=True)
FONT_B = 'C:/Windows/Fonts/msyhbd.ttc'

def font(size): return ImageFont.truetype(FONT_B, size)

def cover(im, w, h, focus=(0.5, 0.5)):
    r = max(w / im.width, h / im.height)
    nw, nh = int(im.width * r + 0.5), int(im.height * r + 0.5)
    im = im.resize((nw, nh), Image.LANCZOS)
    x = int((nw - w) * focus[0]); y = int((nh - h) * focus[1])
    return im.crop((x, y, x + w, y + h))

def rounded(im, radius):
    mask = Image.new('L', im.size, 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle([0, 0, im.width - 1, im.height - 1], radius=radius, fill=255)
    out = im.convert('RGBA'); out.putalpha(mask)
    return out

def phone(screen_path, height, radius=44, tilt=-4):
    sc = Image.open(screen_path).convert('RGB')
    sw = int(round(sc.width * height / sc.height))
    sc = sc.resize((sw, height), Image.LANCZOS)
    body_pad = 14
    W, H = sw + body_pad * 2, height + body_pad * 2
    body = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    d.rounded_rectangle([0, 0, W - 1, H - 1], radius=radius + body_pad, fill=(22, 14, 10, 255))
    d.rounded_rectangle([2, 2, W - 3, H - 3], radius=radius + body_pad, outline=(255, 196, 120, 180), width=3)
    sc_r = rounded(sc, radius)
    body.paste(sc_r, (body_pad, body_pad), sc_r)
    # 顶部刘海小横条
    d = ImageDraw.Draw(body)
    d.rounded_rectangle([W // 2 - 46, body_pad + 10, W // 2 + 46, body_pad + 22], radius=6, fill=(18, 12, 8, 235))
    if tilt:
        body = body.rotate(tilt, expand=True, resample=Image.BICUBIC)
    return body

def shadow(canvas, layer, xy, blur=34, alpha=150, offset=(0, 26)):
    a = layer.split()[3]
    sh = Image.new('RGBA', layer.size, (0, 0, 0, alpha))
    sh.putalpha(a.point(lambda v: int(v * alpha / 255)))
    sh = sh.filter(ImageFilter.GaussianBlur(blur))
    canvas.alpha_composite(sh, (xy[0] + offset[0], xy[1] + offset[1]))

def text_stroke(draw, xy, text, fnt, fill, stroke=8, stroke_fill=(40, 18, 6, 255), anchor='la'):
    draw.text(xy, text, font=fnt, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill, anchor=anchor)

# ---------- 图标 512 ----------
key = Image.open(os.path.join(ROOT, 'art/concept/concept_key_art.png')).convert('RGB')
logo = Image.open(os.path.join(ROOT, 'assets/logo.png')).convert('RGBA')
ic = cover(key, 512, 512, focus=(0.5, 0.42)).convert('RGBA')
# 暖色暗角 + 底部渐变
grad = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
gd = ImageDraw.Draw(grad)
for y in range(512):
    a = int(150 * (y / 512) ** 1.6)
    gd.line([(0, y), (512, y)], fill=(16, 8, 4, a))
ic = Image.alpha_composite(ic, grad)
lw = 460
lh = int(logo.height * lw / logo.width)
lg = logo.resize((lw, lh), Image.LANCZOS)
# 图标内 LOGO 放到中下方
ic.alpha_composite(lg, ((512 - lw) // 2, 512 - lh - 34))
ic.convert('RGB').save(os.path.join(OUT, 'icon-512.png'))


def grad_text(canvas, xy, text, fnt, top=(255,244,190,255), bottom=(255,168,48,255), stroke=10, stroke_fill=(48,20,6,255), shadow_off=(0,12), shadow_alpha=170, anchor='la'):
    # 阴影 + 描边 + 竖向渐变填充
    tmp = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(tmp)
    x, y = xy
    if anchor == 'ma':
        tw = d.textlength(text, font=fnt); x = x - tw / 2
    elif anchor == 'la':
        pass
    # 阴影
    sh = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.text((x + shadow_off[0], y + shadow_off[1]), text, font=fnt, fill=(0, 0, 0, shadow_alpha), stroke_width=stroke, stroke_fill=(0, 0, 0, shadow_alpha))
    sh = sh.filter(ImageFilter.GaussianBlur(8))
    canvas.alpha_composite(sh)
    # 描边
    d.text((x, y), text, font=fnt, fill=stroke_fill, stroke_width=stroke, stroke_fill=stroke_fill)
    # 渐变填充（mask）
    mask = Image.new('L', canvas.size, 0)
    md = ImageDraw.Draw(mask)
    md.text((x, y), text, font=fnt, fill=255)
    bbox = mask.getbbox()
    if bbox:
        grad = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
        gd = ImageDraw.Draw(grad)
        y0, y1 = bbox[1], bbox[3]
        for yy in range(y0, y1 + 1):
            t = (yy - y0) / max(1, y1 - y0)
            col = tuple(int(top[i] * (1 - t) + bottom[i] * t) for i in range(3)) + (255,)
            gd.line([(bbox[0], yy), (bbox[2], yy)], fill=col)
        grad.putalpha(mask)
        canvas.alpha_composite(grad)

# ---------- 横版宣传图 1920x1080（仅完整标题，无多余文案） ----------
W, H = 1920, 1080
bg = cover(key, W, H, focus=(0.55, 0.38)).convert('RGBA')
ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
od = ImageDraw.Draw(ov)
for x in range(W):
    t = max(0.0, 1 - x / 1280)
    a = int(232 * (t ** 1.35))
    od.line([(x, 0), (x, H)], fill=(14, 7, 3, a))
for y in range(H):
    a = int(120 * (y / H) ** 2)
    od.line([(0, y), (W, y)], fill=(8, 4, 2, a))
bg = Image.alpha_composite(bg, ov)

b = ImageDraw.Draw(bg)
lw = 840; lh = int(logo.height * lw / logo.width)
lg = logo.resize((lw, lh), Image.LANCZOS)
shadow(bg, lg, (76, 150), blur=26, alpha=170, offset=(0, 18))
bg.alpha_composite(lg, (76, 150))
grad_text(bg, (100, 560), '食材大逃亡', font(168), top=(255, 246, 200, 255), bottom=(255, 150, 40, 255), stroke=12)

ph = phone(os.path.join(ROOT, 'shots/08_sweep_tele.png'), 900, tilt=-4)
px = W - ph.width - 100; py = (H - ph.height) // 2 + 6
shadow(bg, ph, (px, py), blur=40, alpha=190, offset=(0, 34))
bg.alpha_composite(ph, (px, py))

bg.convert('RGB').save(os.path.join(OUT, 'banner-1920x1080-v2.jpg'), quality=90, optimize=True)

# ---------- 方图 1440x1440（仅完整标题） ----------
S = 1440
sq = cover(key, S, S, focus=(0.5, 0.32)).convert('RGBA')
ov = Image.new('RGBA', (S, S), (0, 0, 0, 0))
od = ImageDraw.Draw(ov)
for y in range(S):
    t = max(0.0, (y - 200) / (S - 200))
    a = int(225 * (t ** 1.25))
    od.line([(0, y), (S, y)], fill=(12, 6, 3, a))
for y in range(480):
    t = 1 - y / 480
    a = int(150 * (t ** 1.5))
    od.line([(0, y), (S, y)], fill=(12, 6, 3, a))
sq = Image.alpha_composite(sq, ov)

lw = 940; lh = int(logo.height * lw / logo.width)
lg = logo.resize((lw, lh), Image.LANCZOS)
shadow(sq, lg, ((S - lw) // 2, 36), blur=26, alpha=170, offset=(0, 18))
sq.alpha_composite(lg, ((S - lw) // 2, 36))
grad_text(sq, (S // 2, 486), '食材大逃亡', font(172), top=(255, 246, 200, 255), bottom=(255, 150, 40, 255), stroke=13, anchor='ma')

ph = phone(os.path.join(ROOT, 'shots/10_heavy_tele.png'), 610, tilt=3)
px = (S - ph.width) // 2; py = S - ph.height - 4
shadow(sq, ph, (px, py), blur=38, alpha=190, offset=(0, 30))
sq.alpha_composite(ph, (px, py))

sq.convert('RGB').save(os.path.join(OUT, 'square-1440x1440-v2.jpg'), quality=90, optimize=True)
print('v2 done')
