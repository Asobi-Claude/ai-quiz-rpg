"""Draw the app icon: an open old book with a white quill on a wooden desk.

Painterly vector art, drawn at 4x and scaled down (no pixel art).
Outputs:
  public/icons/icon-192.png, icon-512.png                   purpose "any"      (picture fills the square)
  public/icons/icon-maskable-192.png, icon-maskable-512.png purpose "maskable" (book and quill inside the 80% safe circle)

Needs Pillow and numpy. Usage: python3 scripts/make_icons.py
"""
import math
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

D = 512          # design units
SS = 4           # supersampling factor
S = D * SS


def P(pts):
    return [(x * SS, y * SS) for x, y in pts]


def bez(p0, p1, p2, p3, n=40):
    out = []
    for i in range(n + 1):
        t = i / n
        a = (1 - t) ** 3
        b = 3 * (1 - t) ** 2 * t
        c = 3 * (1 - t) * t ** 2
        d = t ** 3
        out.append((a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]))
    return out


def mask_poly(pts):
    m = Image.new("L", (S, S), 0)
    ImageDraw.Draw(m).polygon(P(pts), fill=255)
    return m


def mask_ellipse(box):
    m = Image.new("L", (S, S), 0)
    ImageDraw.Draw(m).ellipse([v * SS for v in box], fill=255)
    return m


def _grad(t, c0, c1):
    import numpy as np
    t = np.clip(t, 0, 1)[..., None]
    a = np.array(c0, dtype=float)
    b = np.array(c1, dtype=float)
    rgb = (a + (b - a) * t).astype("uint8")
    alpha = np.full(rgb.shape[:2] + (1,), 255, dtype="uint8")
    return Image.fromarray(np.concatenate([rgb, alpha], axis=2), "RGBA").resize((S, S), Image.BICUBIC)


def _grid(w=512):
    import numpy as np
    v = (np.arange(w) + 0.5) / w * D
    return np.meshgrid(v, v)


def lin_grad(c0, c1, p0, p1):
    x, y = _grid()
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    return _grad(((x - p0[0]) * dx + (y - p0[1]) * dy) / (dx * dx + dy * dy), c0, c1)


def rad_grad(c0, c1, center, r):
    import numpy as np
    x, y = _grid()
    return _grad(np.hypot(x - center[0], y - center[1]) / r, c0, c1)


def fill(img, mask, color_or_img):
    if isinstance(color_or_img, tuple):
        src = Image.new("RGBA", (S, S), color_or_img + (255,) if len(color_or_img) == 3 else color_or_img)
    else:
        src = color_or_img
    img.paste(src, (0, 0), mask)


def glow(img, mask, color, radius, strength=1.0):
    m = mask.filter(ImageFilter.GaussianBlur(radius * SS))
    if strength != 1.0:
        m = m.point(lambda v: min(255, int(v * strength)))
    layer = Image.new("RGBA", (S, S), color + (255,))
    img.paste(layer, (0, 0), m)


def shrink(m, px):
    return m.filter(ImageFilter.MinFilter(int(px * SS) * 2 + 1))


def grow(m, px):
    return m.filter(ImageFilter.MaxFilter(int(px * SS) * 2 + 1))


def outline(img, m, px, color):
    ring = ImageChops.subtract(grow(m, px), m)
    fill(img, ring, color)

import numpy as np  # noqa: E402

RNG = np.random.default_rng(7)


def from_array(a):
    return Image.fromarray(np.clip(a, 0, 255).astype("uint8"), "RGB").resize((S, S), Image.BICUBIC).convert("RGBA")


def vignette(rgb, strength=0.55):
    h, w, _ = rgb.shape
    y, x = np.mgrid[0:h, 0:w]
    d = np.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2))
    return rgb * (1 - strength * np.clip(d - 0.35, 0, 1)[..., None] ** 1.3)


def bg_wood():
    w = 512
    y, x = np.mgrid[0:w, 0:w].astype(float)
    plank = (y // 128) % 2
    grain = np.sin(y * 0.55 + 2.2 * np.sin(x * 0.006 + y * 0.03) + plank * 2) * 0.5 + 0.5
    n = RNG.normal(0, 1, (w // 4, w))
    n = np.array(Image.fromarray(((n * 40) + 128).clip(0, 255).astype("uint8")).resize((w, w), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.5))) / 255 - 0.5
    base = np.array([128, 72, 38], float)
    dark = np.array([84, 42, 20], float)
    t = (0.55 + 0.22 * grain + 0.5 * n - 0.08 * plank)[..., None]
    rgb = dark + (base - dark) * np.clip(t, 0, 1.2)
    seam = (np.abs((y % 128) - 0) < 2)[..., None]
    rgb = np.where(seam, rgb * 0.55, rgb)
    return from_array(vignette(rgb, 0.75))


def drop_shadow(img, mask, dx, dy, blur, alpha=0.6):
    m = ImageChops.offset(mask, int(dx * SS), int(dy * SS)).filter(ImageFilter.GaussianBlur(blur * SS))
    img.paste(Image.new("RGBA", (S, S), (20, 8, 2, 255)), (0, 0), m.point(lambda v: int(v * alpha)))


def aged(mask, c_mid, c_edge, center, r):
    """Paper colour: light in the middle, browner toward the edges, with faint blotches."""
    g = rad_grad(c_mid, c_edge, center, r)
    n = RNG.normal(0, 1, (128, 128))
    n = Image.fromarray(((n * 28) + 128).clip(0, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(3)).resize((S, S), Image.BICUBIC)
    spot = Image.new("RGBA", (S, S), (150, 110, 60, 255))
    g.paste(spot, (0, 0), n.point(lambda v: max(0, v - 140) * 2))
    return g


# ------------------------------------------------------------------ open antique book
def old_book(img, cx=256, cy=330, scale=1.0, cover=(78, 40, 22), ink=(40, 24, 14), shadow=True):
    def T(pts):
        return [(cx + (x - 256) * scale, cy + (y - 330) * scale) for x, y in pts]

    def page_pts(s, dy=0, inset=0):
        top = bez((256, 262 + dy), (256 - s * 60, 226 + dy), (256 - s * 130, 218 + dy), (256 - s * (186 - inset), 236 + dy))
        bot = bez((256 - s * (190 - inset), 396 + dy), (256 - s * 130, 380 + dy), (256 - s * 62, 386 + dy), (256, 416 + dy))
        return T(top + bot)

    cov = []
    for s in (1, -1):
        top = bez((256, 282), (256 - s * 60, 248), (256 - s * 140, 242), (256 - s * 208, 258))
        bot = bez((256 - s * 212, 418), (256 - s * 140, 404), (256 - s * 62, 410), (256, 444))
        cov.append(mask_poly(T(top + bot)))
    cm = ImageChops.lighter(*cov)
    if shadow:
        drop_shadow(img, cm, 8 * scale, 14 * scale, 14 * scale, 0.75)
    outline(img, cm, 3 * scale, ink)
    fill(img, cm, lin_grad(tuple(int(v * 1.25) for v in cover), tuple(int(v * 0.7) for v in cover), (cx, cy - 80 * scale), (cx, cy + 110 * scale)))
    for i, dy in enumerate((20, 13, 7)):
        for s in (1, -1):
            m = mask_poly(page_pts(s, dy, inset=2 + i))
            fill(img, m, (206 - i * 8, 182 - i * 8, 136 - i * 6))
            outline(img, m, 1.2 * scale, (150, 120, 80))
    pages = [mask_poly(page_pts(1)), mask_poly(page_pts(-1))]
    pm = ImageChops.lighter(*pages)
    outline(img, pm, 2 * scale, (110, 80, 50))
    fill(img, pages[0], aged(pages[0], (246, 232, 196), (184, 142, 84), (cx - 100 * scale, cy - 10 * scale), 150 * scale))
    fill(img, pages[1], aged(pages[1], (246, 232, 196), (184, 142, 84), (cx + 100 * scale, cy - 10 * scale), 150 * scale))
    # gutter shadow
    for s in (1, -1):
        g = lin_grad((120, 84, 44), (246, 232, 198), (cx, 0), (cx - s * 34 * scale, 0))
        band = Image.new("L", (S, S), 0)
        x0, x1 = sorted([cx * SS, (cx - s * 34 * scale) * SS])
        ImageDraw.Draw(band).rectangle([x0, 0, x1, S], fill=255)
        m = ImageChops.multiply(pages[0 if s == 1 else 1], band)
        img.paste(g, (0, 0), m.point(lambda v: int(v * 0.55)))
    # text: many thin lines in two columns, following the page curve
    d = ImageDraw.Draw(img)
    for s in (1, -1):
        for k in range(13):
            y0 = 266 + k * 9
            x0, x1 = 256 - s * 30, 256 - s * 160
            if k in (5, 12):
                x1 = 256 - s * 100
            line = T(bez((x0, y0 + 6), (x0 - s * 30, y0 - 4), (x1 + s * 40, y0 - 6), (x1, y0 + 1)))
            d.line(P(line), fill=(128, 104, 78, 255), width=max(1, int(2.2 * scale * SS)))
    return cm, pages


# ------------------------------------------------------------------ black quill with gold fittings
def quill(img, nib, top, width=1.0, shadow=True):
    (x0, y0), (x1, y1) = nib, top
    L = math.hypot(x1 - x0, y1 - y0)
    ux, uy = (x1 - x0) / L, (y1 - y0) / L
    nx, ny = -uy, ux  # left normal

    def at(u, v):  # u along the pen (0 nib .. 1 top), v sideways in design px
        bend = 0.06 * L * math.sin(math.pi * max(0, (u - 0.45) / 0.55)) ** 2  # feather curls a little
        return (x0 + ux * u * L + nx * (v + bend), y0 + uy * u * L + ny * (v + bend))

    layers = []
    # feather vane
    fs, fe = 0.42, 1.0
    left, right = [], []
    for i in range(61):
        u = fs + (fe - fs) * i / 60
        t = (u - fs) / (fe - fs)
        prof = math.sin(math.pi * min(1, t * 1.05)) ** 0.65 * (1 - 0.25 * t)
        wl = 44 * width * prof
        wr = 30 * width * prof
        # ragged edge
        jag = 1 - 0.18 * (math.sin(i * 1.9) > 0.85)
        left.append(at(u, wl * jag))
        right.append(at(u, -wr))
    vane = mask_poly(left + right[::-1])
    shaft_pts = [at(0.05, 5.5 * width), at(0.47, 5 * width), at(0.47, -5 * width), at(0.05, -5.5 * width)]
    shaft = mask_poly(shaft_pts)
    allm = ImageChops.lighter(vane, shaft)
    if shadow:
        drop_shadow(img, allm, 10, 14, 10, 0.7)
    outline(img, vane, 1.6, (120, 118, 116))
    fill(img, vane, lin_grad((255, 255, 255), (224, 226, 234), at(0.7, 30), at(0.7, -30)))
    # barbs: fine, low-contrast strokes inside the vane
    barbs = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    bd = ImageDraw.Draw(barbs)
    for i in range(110):
        u = fs + 0.015 + (fe - fs - 0.03) * i / 110
        t = (u - fs) / (fe - fs)
        prof = math.sin(math.pi * min(1, t * 1.05)) ** 0.65 * (1 - 0.25 * t)
        for side, wmax, col in ((1, 44, (214, 216, 224, 160)), (-1, 30, (190, 192, 204, 150))):
            a = at(u, 0)
            mid = at(u + 0.025, side * wmax * width * prof * 0.5)
            b = at(u + 0.045, side * wmax * width * prof * 0.92)
            bd.line(P([a, mid, b]), fill=col, width=max(1, int(1.0 * SS)))
    clipped = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    clipped.paste(barbs, (0, 0), ImageChops.multiply(vane, barbs.getchannel("A")))
    img.alpha_composite(clipped)
    # soft sheen along the upper side
    sheen = mask_poly([at(0.55, 6), at(0.8, 26), at(0.95, 14), at(0.75, 4)]).filter(ImageFilter.GaussianBlur(10 * SS))
    img.paste(Image.new("RGBA", (S, S), (255, 255, 255, 255)), (0, 0), ImageChops.multiply(sheen, vane).point(lambda v: int(v * 0.6)))
    d = ImageDraw.Draw(img)
    # rachis
    rach = [at(fs + (fe - fs) * i / 30, 0) for i in range(31)]
    d.line(P(rach), fill=(232, 228, 220, 255), width=int(2.6 * width * SS))
    d.line(P([at(fs + (fe - fs) * i / 30, -1.6 * width) for i in range(31)]), fill=(150, 150, 156, 255), width=max(1, int(0.9 * width * SS)))
    # black lacquer shaft with highlight
    fill(img, shaft, lin_grad((60, 50, 50), (8, 6, 8), at(0.3, 5), at(0.3, -5)))
    d.line(P([at(0.08, 2.2 * width), at(0.46, 2.2 * width)]), fill=(150, 140, 140, 255), width=int(1.6 * width * SS))
    # nib
    nibm = mask_poly([at(0.0, 0), at(0.065, 6.5 * width), at(0.065, -6.5 * width)])
    outline(img, nibm, 1.5, (30, 30, 30))
    fill(img, nibm, lin_grad((235, 235, 240), (120, 120, 130), at(0.03, 5), at(0.03, -5)))
    d.line(P([at(0.005, 0), at(0.05, 0)]), fill=(40, 40, 40, 255), width=int(1.2 * SS))
    # gold rings and a jewelled holder
    def ring(u, h, rad):
        m = mask_poly([at(u - h, rad * width), at(u + h, rad * width), at(u + h, -rad * width), at(u - h, -rad * width)])
        outline(img, m, 1.6, (64, 68, 80))
        fill(img, m, lin_grad((246, 248, 252), (128, 134, 150), at(u, rad), at(u, -rad)))
    ring(0.075, 0.012, 7.5)
    ring(0.2, 0.01, 7.5)
    ring(0.33, 0.012, 8)
    ring(0.46, 0.03, 10)
    return allm


def icon(scale=1.0):
    bg, fg = bg_wood(), Image.new("RGBA", (S, S), (0, 0, 0, 0))
    k = lambda v: 256 + (v - 256) * scale
    old_book(fg, cy=k(296), scale=1.18 * scale)
    quill(fg, (k(150), k(408)), (k(452), k(96)), width=1.25 * scale)
    return bg, fg


def render(scale):
    bg, fg = icon(scale)
    bg.alpha_composite(fg)
    return bg.resize((D, D), Image.LANCZOS).convert("RGB")


def main():
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "icons")
    os.makedirs(out, exist_ok=True)
    for name, scale in (("icon", 1.0), ("icon-maskable", 0.8)):
        big = render(scale)
        big.save(os.path.join(out, f"{name}-512.png"), optimize=True)
        big.resize((192, 192), Image.LANCZOS).save(os.path.join(out, f"{name}-192.png"), optimize=True)
        print("wrote", name)


if __name__ == "__main__":
    sys.exit(main())
