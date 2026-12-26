# -*- coding: utf-8 -*-
"""TapTap 开发者平台宣传图 v4：全幅统一场景 + 原版 LOGO + 美术化副标题「食材大逃亡」。"""
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops, ImageEnhance
import os, math

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'dist', 'taptap-platform', 'materials')
ART = os.path.join(ROOT, 'art', 'promo-v4')
FONT = 'C:/Windows/Fonts/STHUPO.TTF'
LOGO = os.path.join(ROOT, 'assets', 'logo.png')


def cover(im, w, h, focus=(0.5, 0.5)):
    r = max(w / im.width, h / im.height)
    nw, nh = int(im.width * r + 0.5), int(im.height * r + 0.5)
    im2 = im.resize((nw, nh), Image.LANCZOS)
    x = int((nw - w) * focus[0]); y = int((nh - h) * focus[1])
    return im2.crop((x, y, x + w, y + h))


def grade(im, warm=1.04, contrast=1.06, bright=1.02):
    im = ImageEnhance.Brightness(im).enhance(bright)
    im = ImageEnhance.Contrast(im).enhance(contrast)
    r, g, b = im.split()
    r = r.point(lambda v: min(255, int(v * warm)))
    b = b.point(lambda v: max(0, int(v * (2 - warm))))
    return Image.merge('RGB', (r, g, b))


def vignette(im, strength=0.35):
    w, h = im.size
    mask = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(mask)
    # radial falloff
    small = Image.new('L', (w // 4, h // 4), 0)
    sd = ImageDraw.Draw(small)
    sw, sh = small.size
    cx, cy = sw / 2, sh / 2
    maxd = math.hypot(cx, cy)
    for y in range(sh):
        for x in range(sw):
            dist = math.hypot(x - cx, y - cy) / maxd
            t = max(0.0, (dist - 0.55) / 0.45)
            sd.point((x, y), fill=int(255 * strength * (t ** 1.6)))
    mask = small.resize((w, h), Image.BILINEAR).filter(ImageFilter.GaussianBlur(40))
    dark = Image.new('RGB', (w, h), (8, 4, 2))
    return Image.composite(dark, im, mask)


def art_text(text, size=260, tracking=6, rotations=None, dys=None, ss=2):
    """渲染与 LOGO 同风格的 3D 卡通艺术字（奶油描边 + 深棕立体 + 金橙渐变 + 高光）。"""
    S = size * ss
    font = ImageFont.truetype(FONT, S)
    rotations = rotations or [0] * len(text)
    dys = dys or [0] * len(text)

    # 逐字测量并排版
    tmp = Image.new('RGBA', (10, 10))
    td = ImageDraw.Draw(tmp)
    boxes = []
    total_w = 0
    for i, ch in enumerate(text):
        bb = td.textbbox((0, 0), ch, font=font)
        cw = bb[2] - bb[0]; chh = bb[3] - bb[1]
        boxes.append((ch, bb, cw, chh))
        total_w += cw + (tracking * ss if i < len(text) - 1 else 0)
    pad = int(S * 0.42)
    W = total_w + pad * 2
    H = int(S * 1.55) + pad * 2

    # 逐字单独画到 mask，应用旋转/错落
    def render_chars(stroke_w=0, fill=255):
        layer = Image.new('L', (W, H), 0)
        x = pad
        for i, (ch, bb, cw, chh) in enumerate(boxes):
            glyph = Image.new('L', (cw + stroke_w * 2 + 8, chh + stroke_w * 2 + 8), 0)
            gd = ImageDraw.Draw(glyph)
            gd.text((stroke_w + 4 - bb[0], stroke_w + 4 - bb[1]), ch, font=font, fill=fill,
                    stroke_width=stroke_w, stroke_fill=fill)
            if rotations[i]:
                glyph = glyph.rotate(rotations[i], resample=Image.BICUBIC, expand=True)
            gx = int(x + cw / 2 - glyph.width / 2)
            gy = int(pad + (S * 1.18) / 2 - glyph.height / 2 + dys[i] * ss)
            layer.paste(glyph, (gx, gy), glyph)
            x += cw + tracking * ss
        return layer

    core = render_chars(0)
    # 包围盒
    bbox = core.getbbox()
    cw_, ch_ = bbox[2] - bbox[0], bbox[3] - bbox[1]
    # 各层 mask（裁剪到统一区域）
    def crop(m): return m.crop(bbox)
    core = crop(core)
    brown_stroke = crop(render_chars(int(9 * ss)))
    cream_stroke = crop(render_chars(int(17 * ss)))

    lw, lh = core.size
    out_pad = int(26 * ss)
    CW, CH = lw + out_pad * 2 + int(14 * ss), lh + out_pad * 2 + int(22 * ss)
    ox, oy = out_pad, out_pad

    def place(mask, dx=0, dy=0):
        m = Image.new('L', (CW, CH), 0)
        m.paste(mask, (ox + dx, oy + dy))
        return m

    canvas = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))

    # 1) 外层柔和暖光（让字与场景融合）
    glow_m = place(cream_stroke, 0, 0)
    glow = Image.new('RGBA', (CW, CH), (255, 170, 60, 0))
    glow.putalpha(glow_m.filter(ImageFilter.GaussianBlur(int(14 * ss))).point(lambda v: int(v * 0.55)))
    canvas.alpha_composite(glow)

    # 2) 投影
    sh_m = place(cream_stroke, int(2 * ss), int(16 * ss))
    shadow = Image.new('RGBA', (CW, CH), (10, 4, 1, 0))
    shadow.putalpha(sh_m.filter(ImageFilter.GaussianBlur(int(10 * ss))).point(lambda v: int(v * 0.72)))
    canvas.alpha_composite(shadow)

    # 3) 奶油色贴纸外描边
    cream_m = place(cream_stroke, 0, 0)
    cream = Image.new('RGBA', (CW, CH), (255, 242, 210, 255))
    cream.putalpha(cream_m)
    canvas.alpha_composite(cream)

    # 4) 深棕立体挤出（向下向右多层）
    depth = int(11 * ss)
    ext = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    brown_m = place(brown_stroke, 0, 0)
    for d in range(depth, 0, -1):
        t = d / depth
        col = (int(74 - 30 * t), int(32 - 14 * t), int(12 - 5 * t), 255)
        layer = Image.new('RGBA', (CW, CH), col)
        m = place(brown_stroke, int(round(d * 0.42)), d)
        layer.putalpha(m)
        ext.alpha_composite(layer)
    canvas.alpha_composite(ext)
    # 正面深棕描边
    brown = Image.new('RGBA', (CW, CH), (62, 27, 10, 255))
    brown.putalpha(brown_m)
    canvas.alpha_composite(brown)

    # 5) 字面渐变（奶油白 → 蜜金 → 暖橙）
    face_m = place(core, 0, 0)
    fb = face_m.getbbox()
    grad = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    y0, y1 = fb[1], fb[3]
    stops = [(0.00, (255, 252, 232)), (0.30, (255, 238, 170)), (0.58, (255, 208, 96)),
             (0.82, (255, 168, 46)), (1.00, (238, 124, 22))]
    for yy in range(y0, y1 + 1):
        t = (yy - y0) / max(1, y1 - y0)
        for k in range(len(stops) - 1):
            if stops[k][0] <= t <= stops[k + 1][0]:
                a, b = stops[k], stops[k + 1]
                u = (t - a[0]) / max(1e-6, b[0] - a[0])
                col = tuple(int(a[1][i] * (1 - u) + b[1][i] * u) for i in range(3))
                break
        gd.line([(fb[0], yy), (fb[2], yy)], fill=col + (255,))
    grad.putalpha(face_m)
    canvas.alpha_composite(grad)

    # 6) 顶部高光（字面上沿亮边）
    hi_m = ImageChops.subtract(face_m, place(core, 0, int(3 * ss)))
    hi = Image.new('RGBA', (CW, CH), (255, 255, 245, 0))
    hi.putalpha(hi_m.point(lambda v: int(v * 0.85)))
    canvas.alpha_composite(hi)

    # 7) 底部内阴影（增强立体感）
    lo_m = ImageChops.subtract(face_m, place(core, 0, -int(5 * ss)))
    lo = Image.new('RGBA', (CW, CH), (120, 48, 6, 0))
    lo.putalpha(lo_m.point(lambda v: int(v * 0.45)))
    canvas.alpha_composite(lo)

    # 8) 斜向光泽（左上方柔和亮带，仅落在字面内）
    gloss = Image.new('L', (CW, CH), 0)
    gd2 = ImageDraw.Draw(gloss)
    gd2.ellipse([-CW * 0.1, fb[1] - lh * 0.45, CW * 0.95, fb[1] + lh * 0.42], fill=110)
    gloss = gloss.filter(ImageFilter.GaussianBlur(int(18 * ss)))
    gloss = ImageChops.multiply(gloss, face_m)
    gl = Image.new('RGBA', (CW, CH), (255, 255, 255, 0))
    gl.putalpha(gloss)
    canvas.alpha_composite(gl)

    # 回到目标尺寸
    out_w, out_h = CW // ss, CH // ss
    return canvas.resize((out_w, out_h), Image.LANCZOS)


def add_glow_and_shadow(canvas, layer, xy, glow_color=(255, 150, 40), glow_alpha=0.5, glow_blur=34,
                        shadow_alpha=0.65, shadow_offset=(0, 18), shadow_blur=20, glow_spread=10):
    """把 LOGO 以投影+暖色辉光融合进场景。"""
    x, y = xy
    pad = glow_blur * 2 + 20
    w, h = layer.size
    tmp = Image.new('RGBA', (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    tmp.alpha_composite(layer, (pad, pad))
    a = tmp.split()[3]
    # glow
    gl = Image.new('RGBA', tmp.size, glow_color + (0,))
    gm = a.filter(ImageFilter.MaxFilter(glow_spread * 2 + 1)).filter(ImageFilter.GaussianBlur(glow_blur))
    gl.putalpha(gm.point(lambda v: int(v * glow_alpha)))
    # shadow
    sh = Image.new('RGBA', tmp.size, (8, 3, 1, 0))
    sm = a.filter(ImageFilter.GaussianBlur(shadow_blur))
    sh.putalpha(sm.point(lambda v: int(v * shadow_alpha)))
    canvas.alpha_composite(gl, (x - pad, y - pad))
    canvas.alpha_composite(sh, (x - pad + shadow_offset[0], y - pad + shadow_offset[1]))
    canvas.alpha_composite(layer, (x, y))


def sparkle(canvas, cx, cy, r, color=(255, 236, 170), alpha=230):
    layer = Image.new('RGBA', (r * 4, r * 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = r * 2
    pts = [(c, c - r), (c + r * 0.22, c - r * 0.22), (c + r, c), (c + r * 0.22, c + r * 0.22),
           (c, c + r), (c - r * 0.22, c + r * 0.22), (c - r, c), (c - r * 0.22, c - r * 0.22)]
    d.polygon(pts, fill=color + (alpha,))
    layer = layer.filter(ImageFilter.GaussianBlur(1.2))
    canvas.alpha_composite(layer, (int(cx - r * 2), int(cy - r * 2)))


def dash(canvas, x, y, length, thickness, angle, color=(255, 214, 90), alpha=235):
    layer = Image.new('RGBA', (length * 2, length * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = length
    h = thickness
    d.rounded_rectangle([c - length // 2, c - h // 2, c + length // 2, c + h // 2], radius=h // 2, fill=color + (alpha,))
    layer = layer.rotate(angle, resample=Image.BICUBIC)
    canvas.alpha_composite(layer, (int(x - length), int(y - length)))


def build_wide():
    W, H = 1920, 1080
    raw = Image.open(os.path.join(ART, 'wide-ai-raw.png')).convert('RGB')
    bg = cover(raw, W, H, focus=(0.5, 0.5))
    bg = grade(bg, warm=1.03, contrast=1.06, bright=1.03)
    bg = vignette(bg, 0.30).convert('RGBA')

    # 左上角标题区域轻微压暗，让标题与场景融合且清晰（柔和渐变，不是色块）
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    for y in range(560):
        for_x = max(0.0, 1 - y / 560)
        a = int(92 * (for_x ** 1.5))
        od.line([(0, y), (int(940 * (1 - y / 700)), y)], fill=(14, 6, 2, a))
    ov = ov.filter(ImageFilter.GaussianBlur(60))
    bg = Image.alpha_composite(bg, ov)

    logo = Image.open(LOGO).convert('RGBA')
    lw = 672
    lh = int(logo.height * lw / logo.width)
    lg = logo.resize((lw, lh), Image.LANCZOS)
    lx, ly = 22, 18
    add_glow_and_shadow(bg, lg, (lx, ly), glow_color=(255, 156, 48), glow_alpha=0.55, glow_blur=30,
                        shadow_alpha=0.7, shadow_offset=(0, 16), shadow_blur=18, glow_spread=8)

    sub = art_text('食材大逃亡', size=176, tracking=4, rotations=[-2.5, 1.8, -1.5, 2.2, -2.0],
                   dys=[2, -5, 3, -4, 4])
    sw = 610
    sh = int(sub.height * sw / sub.width)
    sub_s = sub.resize((sw, sh), Image.LANCZOS)
    logo_visible_bottom = ly + lh * 582 / 592
    sb = sub_s.split()[3].point(lambda v: 255 if v > 24 else 0).getbbox()
    sx = 44 + (lw * 0 - 0) + (int(round((lw - (sb[2] - sb[0])) / 2 - sb[0]))) - 4
    sy = int(round(logo_visible_bottom - 4 - sb[1]))
    add_glow_and_shadow(bg, sub_s, (sx, sy), glow_color=(255, 150, 40), glow_alpha=0.5, glow_blur=26,
                        shadow_alpha=0.75, shadow_offset=(0, 12), shadow_blur=14, glow_spread=6)

    # 与 LOGO 呼应的金色速度线
    dash(bg, 626, 166, 74, 16, 24)
    dash(bg, 654, 210, 54, 14, 24)
    dash(bg, 592, 130, 46, 13, 24)
    # 少量星芒
    sparkle(bg, 738, 388, 20)
    sparkle(bg, 64, 512, 15)
    sparkle(bg, 626, 478, 12)

    bg.convert('RGB').save(os.path.join(OUT, 'banner-1920x1080-v4.jpg'), quality=92, optimize=True)
    bg.convert('RGB').save(os.path.join(ART, 'preview-banner-v4.jpg'), quality=88)
    print('banner v4', bg.size)


def build_square():
    S = 1440
    raw = Image.open(os.path.join(ART, 'square-ai-raw.png')).convert('RGB')
    bg = cover(raw, S, S, focus=(0.5, 0.5))
    bg = grade(bg, warm=1.03, contrast=1.06, bright=1.03)
    bg = vignette(bg, 0.26).convert('RGBA')

    # 顶部柔和压暗，融入标题
    ov = Image.new('RGBA', (S, 520), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    for y in range(520):
        t = max(0.0, 1 - y / 520)
        od.line([(0, y), (S, y)], fill=(12, 5, 2, int(105 * (t ** 1.5))))
    ov = ov.filter(ImageFilter.GaussianBlur(50))
    bg.alpha_composite(ov, (0, 0))

    logo = Image.open(LOGO).convert('RGBA')
    lw = 604
    lh = int(logo.height * lw / logo.width)
    lg = logo.resize((lw, lh), Image.LANCZOS)
    lx, ly = (S - lw) // 2, 10
    add_glow_and_shadow(bg, lg, (lx, ly), glow_color=(255, 156, 48), glow_alpha=0.55, glow_blur=30,
                        shadow_alpha=0.7, shadow_offset=(0, 14), shadow_blur=18, glow_spread=8)

    sub = art_text('食材大逃亡', size=176, tracking=4, rotations=[-2.5, 1.8, -1.5, 2.2, -2.0],
                   dys=[2, -5, 3, -4, 4])
    sw = 552
    sh = int(sub.height * sw / sub.width)
    sub_s = sub.resize((sw, sh), Image.LANCZOS)
    logo_visible_bottom = ly + lh * 582 / 592
    sb = sub_s.split()[3].point(lambda v: 255 if v > 24 else 0).getbbox()
    sx = int(round((S - (sb[2] - sb[0])) / 2 - sb[0]))
    sy = int(round(logo_visible_bottom - 4 - sb[1]))
    add_glow_and_shadow(bg, sub_s, (sx, sy), glow_color=(255, 150, 40), glow_alpha=0.5, glow_blur=26,
                        shadow_alpha=0.75, shadow_offset=(0, 12), shadow_blur=14, glow_spread=6)

    dash(bg, 1178, 146, 62, 15, 24)
    dash(bg, 1200, 186, 46, 13, 24)
    sparkle(bg, 1220, 318, 18)
    sparkle(bg, 216, 314, 15)
    sparkle(bg, 250, 82, 12)

    bg.convert('RGB').save(os.path.join(OUT, 'square-1440x1440-v4.jpg'), quality=92, optimize=True)
    bg.convert('RGB').save(os.path.join(ART, 'preview-square-v4.jpg'), quality=88)
    print('square v4', bg.size)


if __name__ == '__main__':
    build_wide()
    build_square()
