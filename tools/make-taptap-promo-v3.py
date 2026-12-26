from PIL import Image, ImageDraw, ImageFilter, ImageFont
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'dist', 'taptap-platform', 'materials')
FONT_B = 'C:/Windows/Fonts/msyhbd.ttc'
def font(size): return ImageFont.truetype(FONT_B, size)
key = Image.open(os.path.join(ROOT, 'art/concept/concept_key_art.png')).convert('RGB')
logo = Image.open(os.path.join(ROOT, 'assets/logo.png')).convert('RGBA')

def cover(im, w, h, focus=(0.5, 0.5)):
    r = max(w / im.width, h / im.height)
    nw, nh = int(im.width * r + 0.5), int(im.height * r + 0.5)
    im2 = im.resize((nw, nh), Image.LANCZOS)
    x = int((nw - w) * focus[0]); y = int((nh - h) * focus[1])
    return im2.crop((x, y, x + w, y + h))

def shadow(canvas, layer, xy, blur=26, alpha=170, offset=(0, 16)):
    a = layer.split()[3]
    sh = Image.new('RGBA', layer.size, (0, 0, 0, alpha))
    sh.putalpha(a.point(lambda v: int(v * alpha / 255)))
    sh = sh.filter(ImageFilter.GaussianBlur(blur))
    canvas.alpha_composite(sh, (xy[0] + offset[0], xy[1] + offset[1]))

def grad_text(canvas, xy, text, fnt, top=(255,246,200,255), bottom=(255,150,40,255), stroke=11, stroke_fill=(48,20,6,255), anchor='la', shadow_alpha=170):
    tmp = Image.new('RGBA', canvas.size, (0,0,0,0))
    d = ImageDraw.Draw(tmp)
    x, y = xy
    if anchor == 'ma':
        tw = d.textlength(text, font=fnt); x -= tw / 2
    sh = Image.new('RGBA', canvas.size, (0,0,0,0))
    sd = ImageDraw.Draw(sh)
    sd.text((x, y + 10), text, font=fnt, fill=(0,0,0,shadow_alpha), stroke_width=stroke, stroke_fill=(0,0,0,shadow_alpha))
    sh = sh.filter(ImageFilter.GaussianBlur(8))
    canvas.alpha_composite(sh)
    d.text((x, y), text, font=fnt, fill=stroke_fill, stroke_width=stroke, stroke_fill=stroke_fill)
    mask = Image.new('L', canvas.size, 0)
    ImageDraw.Draw(mask).text((x, y), text, font=fnt, fill=255)
    bbox = mask.getbbox()
    if bbox:
        grad = Image.new('RGBA', canvas.size, (0,0,0,0))
        gd = ImageDraw.Draw(grad)
        y0, y1 = bbox[1], bbox[3]
        for yy in range(y0, y1 + 1):
            t = (yy - y0) / max(1, y1 - y0)
            col = tuple(int(top[i] * (1 - t) + bottom[i] * t) for i in range(3)) + (255,)
            gd.line([(bbox[0], yy), (bbox[2], yy)], fill=col)
        grad.putalpha(mask)
        canvas.alpha_composite(grad)

# ---------- 16:9 1920x1080 ----------
W, H = 1920, 1080
bg = cover(key, W, H, focus=(0.5, 0.35)).filter(ImageFilter.GaussianBlur(22))
bg = bg.convert('RGBA')
dark = Image.new('RGBA', (W, H), (14, 7, 3, 150))
bg = Image.alpha_composite(bg, dark)
# 主视觉整幅插画（右侧，完整不裁切）
fh = H
fw = int(key.width * fh / key.height)
fg = key.resize((fw, fh), Image.LANCZOS).convert('RGBA')
# 左侧与背景柔和融合
mask = Image.new('L', (fw, fh), 255)
md = ImageDraw.Draw(mask)
blend_w = 220
for x in range(blend_w):
    md.line([(x, 0), (x, fh)], fill=int(255 * (x / blend_w) ** 1.2))
fg.putalpha(mask)
bg.alpha_composite(fg, (W - fw + 20, 0))
# 左侧暗色渐变，保证标题可读
ov = Image.new('RGBA', (W, H), (0,0,0,0))
od = ImageDraw.Draw(ov)
for x in range(W):
    t = max(0.0, 1 - x / 1180)
    a = int(225 * (t ** 1.3))
    od.line([(x, 0), (x, H)], fill=(12, 6, 3, a))
for y in range(H):
    a = int(80 * (y / H) ** 2)
    od.line([(0, y), (W, y)], fill=(8, 4, 2, a))
bg = Image.alpha_composite(bg, ov)

lw = 780; lh = int(logo.height * lw / logo.width)
lg = logo.resize((lw, lh), Image.LANCZOS)
bg.alpha_composite(lg, (86, 150))
grad_text(bg, (98, 556), '食材大逃亡', font(176), stroke=12)
bg.convert('RGB').save(os.path.join(OUT, 'banner-1920x1080-v3.jpg'), quality=90, optimize=True)

# ---------- 1:1 1440x1440 ----------
S = 1440
sq = cover(key, S, S, focus=(0.5, 0.45)).convert('RGBA')
# 底部暗色渐变
ov = Image.new('RGBA', (S, S), (0,0,0,0))
od = ImageDraw.Draw(ov)
for y in range(S):
    t = max(0.0, (y - 760) / (S - 760))
    a = int(238 * (t ** 1.12))
    od.line([(0, y), (S, y)], fill=(12, 6, 3, a))
sq = Image.alpha_composite(sq, ov)

lw = 640; lh = int(logo.height * lw / logo.width)
lg = logo.resize((lw, lh), Image.LANCZOS)
sq.alpha_composite(lg, ((S - lw) // 2, 926))
grad_text(sq, (S // 2, 1218), '食材大逃亡', font(122), stroke=10, anchor='ma')
sq.convert('RGB').save(os.path.join(OUT, 'square-1440x1440-v3.jpg'), quality=90, optimize=True)
print('v3 done')
