"""Builds Pennypier Sign, the lettering used all over the game, from pen strokes defined here.

A sign painter's slab: thick down strokes, thin cross strokes, bracketed feet. Two weights.
Needs fonttools, brotli and shapely. Every glyph is original to this repo. Output: src/ui/sign-*.woff2.
"""
import math
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.affinity import scale, translate
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

CAP, XH, DESC = 690, 486, -196


def build(weight, rx, ry, out, slab, slab_h, soft):
    k = ry / rx  # the pen is an ellipse: wide across, thin up and down

    def pen(pts, w=1.0, cap='round'):
        s = LineString([(x * k, y) for x, y in pts]).buffer(ry * w, quad_segs=12, cap_style=cap, join_style='round')
        return scale(s, 1 / k, 1, origin=(0, 0))

    def curve(cx, cy, a, b, t0, t1, n=40):
        return [(cx + a * math.cos(math.radians(t0 + (t1 - t0) * i / n)), cy + b * math.sin(math.radians(t0 + (t1 - t0) * i / n))) for i in range(n + 1)]

    def arc(cx, cy, a, b, t0, t1, w=1.0, cap='round'):
        return pen(curve(cx, cy, a, b, t0, t1), w, cap)

    def ring(cx, cy, a, b):
        return arc(cx, cy, a, b, 0, 360)

    def stem(x, y0, y1, w=1.0):
        return box(x - rx * w, y0, x + rx * w, y1)

    def bar(x0, x1, y, w=1.0):
        return box(x0, y - ry * w, x1, y + ry * w)

    def foot(x, y, up=1, l=None, r=None, w=1.0):
        """A bracketed slab at the end of a stem. `up` is 1 for a foot and -1 for a head."""
        l = slab if l is None else l
        r = slab if r is None else r
        a, b, br = x - rx * w - l, x + rx * w + r, slab_h * 0.95
        q = [(a, y), (b, y), (b, y + up * slab_h), (x + rx * w, y + up * (slab_h + (br if r else 0))), (x - rx * w, y + up * (slab_h + (br if l else 0))), (a, y + up * slab_h)]
        return Polygon(q)

    def slant(x0, y0, x1, y1, w=1.0):
        """A diagonal with flat ends at the exact heights."""
        s = pen([(x0 + (x0 - x1), y0 + (y0 - y1)), (x1 + (x1 - x0), y1 + (y1 - y0))], w, 'flat')
        lo, hi = min(y0, y1), max(y0, y1)
        return s.intersection(box(-2000, lo, 3000, hi))

    def dot(x, y, r=1.0):
        return scale(Point(0, 0).buffer(rx * 1.12 * r, quad_segs=14), 1, 1).union(Point(0, 0)).buffer(0) if False else translate(Point(0, 0).buffer(rx * 1.1 * r + 6, quad_segs=14), x, y)

    g = {}
    T, H = CAP, XH
    R, RY = 178 + rx * 0.12, H / 2 - ry
    M = H / 2
    ov = 8  # round letters reach a little past the lines
    RY += ov
    s = rx
    # ---- lowercase ----
    def bowl(cx):
        return ring(cx, M, R, RY)
    L = slab + rx  # left edge of a stem letter
    thin = 0.92
    g['a'] = [arc(L + 128, H - 122 + ov, 132, 122 - ry, 158, 0), stem(L + 260, 70, H - 118), arc(L + 118, 142, 128, 142 - ry + ov, 80, 360), pen([(L + 140, 142 * 2 - ry - 2), (L + 262, 142 * 2 - ry + 4)], thin, 'flat'), foot(L + 260, 0, 1, 0, slab), stem(L + 260, 0, 90), dot(L + 12, H - 122, .78)]
    g['b'] = [stem(L, 0, T), foot(L, T, -1, slab, 0), arc(L + R - 10, M, R, RY, 0, 360)]
    g['c'] = [arc(R + rx, M, R, RY, 42, 318), dot(R + rx + R * .72, H - 116, .84)]
    g['d'] = [stem(rx + 2 * R - 10, 0, T), foot(rx + 2 * R - 10, T, -1, slab, 0), foot(rx + 2 * R - 10, 0, 1, 0, slab), arc(rx + R, M, R, RY, 0, 360)]
    g['e'] = [arc(R + rx, M, R, RY, 0, 318), bar(rx + 6, rx * 1.4 + 2 * R, M - 4, .96)]
    g['f'] = [stem(L + 24, 0, T - 170), arc(L + 24 + 130, T - 170, 130, 170 - ry + ov, 180, 48), foot(L + 24, 0), bar(L - 70, L + 190, H - ry * .96), dot(L + 24 + 200, T - 92, .8)]
    g['g'] = [arc(R * .94 + rx, M + 56, R * .92, RY - 52, 0, 360), pen([(R * 1.6, H - 78), (R * 2.0, H - 24), (R * 2.36, H - 22)], 1.05), pen([(rx + 86, 136), (rx + 36, 84), (rx + 70, 34), (rx + 240, 26), (rx + 330, -4)], .95), arc(rx + 176, -92, 186, 88 - 4, 0, 360, .95)]
    g['h'] = [stem(L, 0, T), foot(L, T, -1, slab, 0), foot(L, 0), arc(L + 142, H - 170, 142, 170 - ry + ov, 172, 0), stem(L + 284, 0, H - 168), foot(L + 284, 0)]
    g['i'] = [stem(L, 0, H), foot(L, H, -1, slab, 0), foot(L, 0), dot(L, H + 142)]
    g['j'] = [stem(L + 60, -70, H), foot(L + 60, H, -1, slab, 0), arc(L - 66, -70, 126, 126 - ry, 0, -118), dot(L + 60, H + 142), dot(L - 116, -140, .8)]
    g['k'] = [stem(L, 0, T), foot(L, T, -1, slab, 0), foot(L, 0), slant(L + 30, 170, L + 262, H - slab_h, .78), slant(L + 296, slab_h * .6, L + 118, 300), bar(L + 170, L + 356, H - slab_h / 2, slab_h / 2 / ry), foot(L + 304, 0, 1, slab * .9, slab * .9, .7)]
    g['l'] = [stem(L, 0, T), foot(L, T, -1, slab, 0), foot(L, 0)]
    g['m'] = [stem(L, 0, H), foot(L, H, -1, slab, 0), foot(L, 0, 1, slab, slab * .7), arc(L + 128, H - 160, 128, 160 - ry + ov, 172, 0), stem(L + 256, 0, H - 158), foot(L + 256, 0, 1, slab * .7, slab * .7), arc(L + 384, H - 160, 128, 160 - ry + ov, 172, 0), stem(L + 512, 0, H - 158), foot(L + 512, 0, 1, slab * .7, slab)]
    g['n'] = [stem(L, 0, H), foot(L, H, -1, slab, 0), foot(L, 0), arc(L + 142, H - 170, 142, 170 - ry + ov, 172, 0), stem(L + 284, 0, H - 168), foot(L + 284, 0)]
    g['o'] = [ring(R + rx + 6, M, R + 8, RY)]
    g['p'] = [stem(L, DESC, H), foot(L, H, -1, slab, 0), foot(L, DESC), arc(L + R - 10, M, R, RY, 0, 360)]
    g['q'] = [stem(rx + 2 * R - 10, DESC, H), foot(rx + 2 * R - 10, DESC), arc(rx + R, M, R, RY, 0, 360)]
    g['r'] = [stem(L, 0, H), foot(L, H, -1, slab, 0), foot(L, 0, 1, slab, slab * 1.15), arc(L + 150, H - 178, 150, 178 - ry + ov, 172, 62), dot(L + 222, H - 96, .88)]
    g['s'] = [arc(rx + 132, H - 122 - ry / 2 + 10, 128, 122 - ry / 2, 30, 262, .98), arc(rx + 144, 122 + ry / 2 - 6, 136, 124 - ry / 2 + 2, 98, -148, .98), pen([(rx + 112, M + 18), (rx + 164, M - 10)], 1.25), stem(rx + 258, H - 150, H - 20, .32), stem(rx - 2, 22, 160, .32)]
    g['t'] = [stem(L + 20, 110, H + 120), slant(L + 20 - rx, H - 20, L + 20 + rx * .4, H + 128, .3), arc(L + 20 + 118, 112, 118, 112 - ry + ov, 180, 312), bar(L - 72, L + 196, H - ry * .96)]
    g['u'] = [stem(L, 160, H), foot(L, H, -1, slab, 0), arc(L + 138, 168, 138, 168 - ry + ov, 180, 352), stem(L + 284, 0, H), foot(L + 284, H, -1, slab, 0), foot(L + 284, 0, 1, 0, slab)]
    def heads(x, l=None, r=None, w=.9, y=H):
        return foot(x, y, -1, l, r, w)
    g['v'] = [slant(L, H, L + 162, 0), slant(L + 312, H, L + 162, 0, .66), heads(L), heads(L + 318, w=.5)]
    g['w'] = [slant(L, H, L + 130, 0), slant(L + 250, H, L + 130, 0, .66), slant(L + 250, H, L + 380, 0), slant(L + 494, H, L + 380, 0, .66), heads(L), heads(L + 498, w=.5)]
    g['x'] = [slant(L, H, L + 268, 0), slant(L + 262, H, L + 4, 0, .66), heads(L), heads(L + 268, w=.5), foot(L + 272, 0, 1, None, None, .9), foot(L, 0, 1, None, None, .5)]
    g['y'] = [slant(L, H, L + 164, 6), slant(L + 316, H, L + 84, DESC + 60, .66), heads(L), heads(L + 322, w=.5), dot(L + 58, DESC + 62, .86)]
    g['z'] = [bar(rx, rx + 292, H - ry * 1.1, 1.1), bar(rx - 6, rx + 306, ry * 1.1, 1.1), slant(rx + 40, 30, rx + 248, H - 30), stem(rx + rx * .1, H - 146, H - 10, .36), stem(rx + 300, 10, 150, .36)]
    # ---- capitals ----
    C, CR, CX = T / 2, T / 2 - ry + ov, 252
    g['A'] = [slant(L + 6, 0, L + 226, T, .62), slant(L + 452, 0, L + 226, T), bar(L + 90, L + 370, 196, .95), foot(L, 0, 1, None, None, .5), foot(L + 456, 0, 1, None, None, .9)]
    g['B'] = [stem(L, 0, T), foot(L, T, -1, slab, 0), foot(L, 0, 1, slab, 0), bar(L, L + 180, T - ry), bar(L, L + 200, C + 14), bar(L, L + 200, ry), arc(L + 176, (T + C + 14) / 2, 142, (T - C - 14) / 2 - ry, 90, -90), arc(L + 196, (C + 14) / 2, 158, (C + 14) / 2 - ry, 90, -90)]
    g['C'] = [arc(CX + rx, C, CX, CR, 38, 322), stem(CX + rx + CX * .82, T - 226, T - 6, .34), dot(CX + rx + CX * .75, 156, .6)]
    g['D'] = [stem(L, 0, T), foot(L, T, -1, slab, 0), foot(L, 0, 1, slab, 0), bar(L, L + 180, T - ry), bar(L, L + 180, ry), arc(L + 170, C, 254, C - ry, 90, -90)]
    g['E'] = [stem(L, 0, T), foot(L, T, -1, slab, 0), foot(L, 0, 1, slab, 0), bar(L, L + 340, T - ry), bar(L, L + 236, C + 6), bar(L, L + 356, ry), stem(L + 330, T - 176, T, .34), stem(L + 346, 0, 186, .34), stem(L + 228, C - 76, C + 88, .32)]
    g['F'] = [stem(L, 0, T), foot(L, T, -1, slab, 0), foot(L, 0), bar(L, L + 340, T - ry), bar(L, L + 232, C - 4), stem(L + 330, T - 184, T, .34), stem(L + 224, C - 86, C + 78, .32)]
    g['G'] = [arc(CX + rx, C, CX, CR, 40, 330), stem(CX + rx + CX * .82, T - 216, T - 6, .34), stem(CX * 1.86 + rx, 60, C - 22), foot(CX * 1.86 + rx, C - 18, -1, slab * 1.4, slab)]
    g['H'] = [stem(L, 0, T), foot(L, T, -1), foot(L, 0), stem(L + 396, 0, T), foot(L + 396, T, -1), foot(L + 396, 0), bar(L, L + 396, C + 6)]
    g['I'] = [stem(L, 0, T), foot(L, T, -1), foot(L, 0)]
    g['J'] = [stem(L + 210, 150, T), foot(L + 210, T, -1), arc(L + 76, 152, 134, 152 - ry + ov, 0, -160), dot(L - 40, 150, .88)]
    g['K'] = [stem(L, 0, T), foot(L, T, -1), foot(L, 0), slant(L + 20, 250, L + 352, T - slab_h, .64), slant(L + 388, slab_h * .5, L + 152, 420), foot(L + 366, T, -1, None, None, .4), foot(L + 396, 0, 1, None, None, .8)]
    g['L'] = [stem(L, 0, T), foot(L, T, -1), foot(L, 0, 1, slab, 0), bar(L, L + 330, ry), stem(L + 322, 0, 206, .34)]
    g['M'] = [stem(L, 0, T, .6), stem(L + 540, 0, T), slant(L, T, L + 268, 60), slant(L + 530, T, L + 268, 60, .6), foot(L, 0, 1, None, None, .6), foot(L + 540, 0), foot(L, T, -1, slab, 0, .6), foot(L + 540, T, -1, 0, slab)]
    g['N'] = [stem(L, 0, T, .6), stem(L + 410, 0, T, .6), slant(L + 4, T, L + 406, 0, 1.06), foot(L, 0, 1, None, None, .6), foot(L + 410, T, -1, None, None, .6), foot(L, T, -1, slab, 0, .6)]
    g['O'] = [ring(CX + rx + 6, C, CX + 6, CR)]
    g['P'] = [stem(L, 0, T), foot(L, T, -1, slab, 0), foot(L, 0), bar(L, L + 190, T - ry), bar(L, L + 190, 280), arc(L + 184, (T - ry + 280) / 2, 164, (T - ry - 280) / 2, 90, -90)]
    g['Q'] = [ring(CX + rx + 6, C, CX + 6, CR), pen([(CX - 20, 128), (CX + 90, 116), (CX + 200, -20), (CX + 330, -66)], 1.35)]
    g['R'] = [stem(L, 0, T), foot(L, T, -1, slab, 0), foot(L, 0), bar(L, L + 190, T - ry), bar(L, L + 190, 304), arc(L + 184, (T - ry + 304) / 2, 156, (T - ry - 304) / 2, 90, -90), slant(L + 372, slab_h * .5, L + 172, 312), foot(L + 384, 0, 1, slab * .6, slab, .8)]
    g['S'] = [arc(rx + 178, T - 178, 172, 178 - ry + ov, 28, 256), arc(rx + 192, 186, 182, 186 - ry + ov, 96, -152), pen([(rx + 134, C + 24), (rx + 234, C - 8)], 1.5), stem(rx + 348, T - 212, T - 10, .34), stem(rx + 2, 14, 222, .34)]
    g['T'] = [stem(L + 180, 0, T), foot(L + 180, 0), bar(L - 40, L + 400, T - ry), stem(L - 30, T - 196, T, .34), stem(L + 390, T - 196, T, .34)]
    g['U'] = [stem(L, 200, T), foot(L, T, -1), arc(L + 192, 208, 192, 208 - ry + ov, 180, 360), stem(L + 384, 200, T, .62), foot(L + 384, T, -1, None, None, .62)]
    g['V'] = [slant(L, T, L + 228, 0), slant(L + 440, T, L + 228, 0, .62), heads(L, y=T), heads(L + 446, w=.5, y=T)]
    g['W'] = [slant(L, T, L + 178, 0), slant(L + 350, T, L + 178, 0, .62), slant(L + 350, T, L + 528, 0), slant(L + 690, T, L + 528, 0, .62), heads(L, y=T), heads(L + 696, w=.5, y=T)]
    g['X'] = [slant(L, T, L + 388, 0), slant(L + 376, T, L + 8, 0, .62), heads(L, y=T), heads(L + 382, w=.5, y=T), foot(L + 392, 0, 1, None, None, .9), foot(L + 2, 0, 1, None, None, .5)]
    g['Y'] = [slant(L, T, L + 206, 280), slant(L + 400, T, L + 206, 280, .62), stem(L + 206, 0, 316), foot(L + 206, 0), heads(L, y=T), heads(L + 406, w=.5, y=T)]
    g['Z'] = [bar(rx, rx + 372, T - ry * 1.1, 1.1), bar(rx - 6, rx + 392, ry * 1.1, 1.1), slant(rx + 46, 30, rx + 326, T - 30), stem(rx + rx * .1, T - 200, T - 10, .36), stem(rx + 386, 10, 210, .36)]
    # ---- figures, all one width ----
    F = 500
    c = F / 2
    f = {}
    f['zero'] = [arc(c, C, 164, CR, 0, 360)]
    f['one'] = [stem(c + 10, 0, T), foot(c + 10, 0, 1, slab * 1.3, slab * 1.3), slant(c - 118, T - 138, c + 10 - rx * .2, T - 6, .62)]
    f['two'] = [arc(c - 8, T - 184, 156, 184 - ry + ov, 158, -20), pen([(c + 142, T - 246), (c + 50, 236), (c - 150, ry)], .96), bar(c - 178, c + 172, ry * 1.15, 1.15), stem(c + 168, 0, 150, .34), dot(c - 150, T - 158, .82)]
    f['three'] = [arc(c - 14, T - 166, 146, 166 - ry + ov, 150, -90), arc(c - 14, 190, 168, 190 - ry + ov + 2, 90, -152), dot(c - 146, T - 136, .8), dot(c - 158, 132, .84)]
    f['four'] = [stem(c + 74, 0, T), foot(c + 74, 0, 1, slab * .9, slab * .8), slant(c - 176, 196, c + 60, T, .62), bar(c - 204, c + 196, 188, 1.08)]
    f['five'] = [bar(c - 132, c + 148, T - ry * 1.2, 1.2), stem(c - 122, 330, T, .42), arc(c - 10, 216, 170, 216 - ry + ov, 130, -152), dot(c - 160, 132, .82)]
    f['six'] = [arc(c, 212, 166, 212 - ry + ov, 0, 360), arc(c + 80, 300, 246, T - 300 - ry + ov, 100, 190)]
    f['seven'] = [bar(c - 176, c + 176, T - ry * 1.3, 1.3), stem(c - 170, T - 176, T, .34), pen([(c + 160, T - 40), (c + 20, 330), (c - 26, 150), (c - 30, 0)], 1.35, 'flat')]
    f['eight'] = [arc(c, T - 168, 140, 168 - ry + ov, 0, 360), arc(c, 190, 172, 190 - ry + ov, 0, 360)]
    f['nine'] = [arc(c, T - 212, 166, 212 - ry + ov, 0, 360), arc(c - 80, T - 300, 246, T - 300 - ry + ov, -80, 10)]
    # ---- marks ----
    d = rx * 1.1 + 6
    g['period'] = [dot(d, d)]
    g['middot'] = [dot(d, XH * .55)]
    g['comma'] = [dot(d, d), pen([(d + d * .5, d * .8), (d + d * .3, -40), (d - 24, -112)], .72)]
    g['colon'] = [dot(d, d), dot(d, H - d)]
    g['semicolon'] = [dot(d, H - d), dot(d, d), pen([(d + d * .5, d * .8), (d + d * .3, -40), (d - 24, -112)], .72)]
    g['exclam'] = [Polygon([(d - rx * 1.12, T), (d + rx * 1.12, T), (d + rx * .42, 200), (d - rx * .42, 200)]), dot(d, d)]
    g['question'] = [arc(d + 126, T - 168, 142, 168 - ry + ov, 158, -62), pen([(d + 190, T - 306), (d + 118, 280), (d + 114, 196)], .96, 'flat'), dot(d + 114, d), dot(d, T - 146, .8)]
    tick = lambda x, y: [dot(x, y), pen([(x + d * .5, y - 4), (x + d * .3, y - 74), (x - 20, y - 122)], .72)]
    turn = lambda x, y: [dot(x, y - 92), pen([(x - d * .5, y - 88), (x - d * .3, y - 20), (x + 20, y + 30)], .72)]
    g['quoteright'] = tick(d, T - d)
    g['quoteleft'] = turn(d, T - 10)
    g['quotedblright'] = tick(d, T - d) + tick(d * 3.3, T - d)
    g['quotedblleft'] = turn(d, T - 10) + turn(d * 3.3, T - 10)
    g['hyphen'] = [bar(0, 190, M, 1.15)]
    g['endash'] = [bar(0, 330, M, 1.05)]
    g['emdash'] = [bar(0, 560, M, 1.05)]
    g['underscore'] = [bar(0, 420, -80, 1)]
    g['plus'] = [bar(0, 300, C - 40, 1.2), box(150 - ry * 1.2, C - 190, 150 + ry * 1.2, C + 110)]
    g['minus'] = [bar(0, 300, C - 40, 1.2)]
    g['equal'] = [bar(0, 300, C + 36, 1.1), bar(0, 300, C - 96, 1.1)]
    g['slash'] = [slant(20, -60, 260, T + 40, .7)]
    g['parenleft'] = [arc(250, C - 20, 200, 430, 128, 232)]
    g['parenright'] = [arc(-60, C - 20, 200, 430, 52, -52)]
    g['percent'] = [arc(110, T - 150, 92, 150 - ry, 0, 360, .9), arc(450, 150, 92, 150 - ry, 0, 360, .9), slant(130, 0, 430, T, .55)]
    g['ampersand'] = [arc(214, T - 142, 116, 142 - ry + ov, 0, 360, .96), arc(186, 180, 176, 180 - ry + ov, 70, 340), pen([(150, 440), (300, 210), (486, 14)], 1.2), pen([(352, 120), (420, 230), (436, 330)], .9), bar(360, 520, 330, 1)]
    g['dollar'] = [translate(scale(unary_union(g['S']), .92, .86, origin=(0, 0)), 10, 48), box(196 - ry * .85, -70, 196 + ry * .85, T + 70)]
    g['cent'] = [arc(R + rx, M + 40, R, RY, 42, 318), dot(R + rx + R * .72, H - 76, .84), box(R + rx - ry * .85, -66, R + rx + ry * .85, H + 146)]
    g['degree'] = [arc(118, T - 118, 84, 92, 0, 360, .95)]
    g['ellipsis'] = [dot(d, d), dot(d + 190, d), dot(d + 380, d)]
    g['bullet'] = [dot(90, M, 1.2)]
    g['multiply'] = [pen([(20, C - 180), (270, C + 90)], 1.15), pen([(270, C - 180), (20, C + 90)], 1.15)]
    g['arrowright'] = [bar(0, 400, M + 20, 1.2), pen([(260, M + 160), (420, M + 20), (260, M - 120)], 1.25)]
    g['arrowleft'] = [bar(60, 460, M + 20, 1.2), pen([(200, M + 160), (40, M + 20), (200, M - 120)], 1.25)]
    g['arrowup'] = [box(180 - ry * 1.2, 60, 180 + ry * 1.2, 560), pen([(30, 420), (180, 580), (330, 420)], 1.25)]
    g['arrowdown'] = [box(180 - ry * 1.2, 60, 180 + ry * 1.2, 560), pen([(30, 200), (180, 40), (330, 200)], 1.25)]
    g['check'] = [pen([(10, 300), (150, 110), (420, 580)], 1.7)]
    star = [(math.sin(i * math.pi / 5) * (300 if i % 2 == 0 else 130) + 300, math.cos(i * math.pi / 5) * (300 if i % 2 == 0 else 130) + 300) for i in range(10)]
    g['star'] = [Polygon(star).buffer(14)]
    g['heart'] = [Polygon([(280 + 16 * 17 * math.sin(t) ** 3, 300 + 17 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in [i * math.pi / 40 for i in range(80)]]).buffer(4)]
    g['eacute'] = g['e'] + [pen([(R + 40, H + 70), (R + 140, H + 190)], .95)]

    names = {ch: ch for ch in 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'}
    names |= dict(zip('0123456789', 'zero one two three four five six seven eight nine'.split()))
    names |= {'.': 'period', '\u00b7': 'middot', ',': 'comma', ':': 'colon', ';': 'semicolon', '!': 'exclam', '?': 'question', "'": 'quoteright', '\u2019': 'quoteright', '\u2018': 'quoteleft', '"': 'quotedblright', '\u201c': 'quotedblleft', '\u201d': 'quotedblright', '-': 'hyphen', '\u2013': 'endash', '\u2014': 'emdash', '_': 'underscore', '+': 'plus', '\u2212': 'minus', '=': 'equal', '/': 'slash', '%': 'percent', '&': 'ampersand', '(': 'parenleft', ')': 'parenright', '$': 'dollar', '\u00a2': 'cent', '\u00b0': 'degree', '\u2026': 'ellipsis', '\u2022': 'bullet', '\u00d7': 'multiply', '\u2192': 'arrowright', '\u2190': 'arrowleft', '\u2191': 'arrowup', '\u2193': 'arrowdown', '\u2713': 'check', '\u2605': 'star', '\u2665': 'heart', '\u00e9': 'eacute'}
    side = 30 if weight > 500 else 38
    glyphs, metrics = {}, {}
    for n, w in (('.notdef', 260), ('space', 220 if weight > 500 else 236)):
        glyphs[n], metrics[n] = TTGlyphPen(None).glyph(), (w, 0)

    # Room to take back from letters with an arm that hangs over their neighbour: left, then right.
    tuck = {'f': (0, -74), 'j': (-74, 0), 't': (-6, -34), 'r': (0, -22), 'c': (0, -10), 'T': (-10, -10), 'L': (0, -16), 'P': (0, -10), 'F': (0, -16)}

    def put(name, parts, adv=None):
        shape = unary_union([p.buffer(0) for p in parts])
        shape = shape.buffer(soft).buffer(-2 * soft).buffer(soft).simplify(1.0)
        x0, _, x1, _ = shape.bounds
        # Letters that end in a slab need less air beside them than round ones do.
        lt, rt = tuck.get(name, (0, 0))
        dx = side + lt - x0 if adv is None else 0
        p = TTGlyphPen(None)
        for poly in (shape.geoms if hasattr(shape, 'geoms') else [shape]):
            for i, r in enumerate([poly.exterior, *poly.interiors]):
                pts = [(round(x + dx), round(y)) for x, y in r.coords[:-1]]
                if r.is_ccw == (i == 0):
                    pts.reverse()
                p.moveTo(pts[0])
                for q in pts[1:]:
                    p.lineTo(q)
                p.closePath()
        glyphs[name] = p.glyph()
        metrics[name] = (round(adv or x1 - x0 + 2 * side + lt + rt), round(x0 + dx))

    for n, parts in g.items():
        put(n, parts)
    for n, parts in f.items():
        put(n, parts, F)
    order = list(glyphs)
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap({32: 'space', 160: 'space', **{ord(ch): n for ch, n in names.items()}})
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=860, descent=-250)
    fb.setupNameTable({'familyName': 'Pennypier Sign', 'styleName': 'Bold' if weight > 500 else 'Regular'})
    fb.setupOS2(sTypoAscender=860, sTypoDescender=-250, sTypoLineGap=0, usWinAscent=900, usWinDescent=260, usWeightClass=weight, sxHeight=XH, sCapHeight=CAP)
    fb.setupPost()
    pairs = {'A': {'V': -60, 'W': -46, 'T': -54, 'Y': -60, 'v': -30, 'w': -26, 'y': -30}, 'T': {'a': -60, 'e': -60, 'o': -60, 'r': -36, 'u': -36, 'w': -40, 'y': -40, 'period': -70, 'comma': -70, 'A': -54, 'i': -14, 'h': 0}, 'V': {'a': -46, 'e': -46, 'o': -46, 'A': -60, 'period': -80, 'comma': -80}, 'W': {'a': -36, 'e': -36, 'o': -36, 'A': -46, 'i': -10}, 'Y': {'a': -60, 'e': -60, 'o': -60, 'A': -60, 'u': -40}, 'P': {'a': -26, 'e': -26, 'o': -26, 'period': -90, 'comma': -90, 'A': -50}, 'F': {'a': -26, 'o': -22, 'period': -80, 'comma': -80}, 'L': {'T': -50, 'V': -50, 'W': -40, 'Y': -56, 'y': -26, 'quoteright': -50}, 'r': {'period': -46, 'comma': -46, 'a': -10, 'o': -8, 'e': -8}, 'f': {'period': -20, 'comma': -20}, 'v': {'period': -50, 'comma': -50}, 'w': {'period': -44, 'comma': -44}, 'y': {'period': -50, 'comma': -50}, 'o': {'v': -10, 'w': -8, 'y': -10}, 'R': {'T': -20, 'V': -26, 'W': -20, 'Y': -26}}
    fea = 'feature kern {\n' + '\n'.join(f'  pos {a} {b} {v};' for a, q in pairs.items() for b, v in q.items() if v) + '\n} kern;'
    from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
    addOpenTypeFeaturesFromString(fb.font, fea)
    fb.font.flavor = 'woff2'
    fb.save(out)


build(700, 74, 33, 'src/ui/sign-bold.woff2', 40, 60, 5)
build(400, 47, 23, 'src/ui/sign-regular.woff2', 40, 42, 4)
