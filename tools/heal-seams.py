"""Fills the gaps between the pieces of a scan's skin with the colours beside them.

    python tools/heal-seams.py kitchen

Scans leave black there. Far away, or on Low graphics, it bleeds into the edges
of the pieces and shows as dark cracks. Run it once after
tools/build-kitchen-scans.mjs; build-larder.mjs does its own. Needs pillow and numpy.
"""
import json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

app = Path(__file__).resolve().parent.parent / 'ridgeline/app'


def pieces(name, wide, high):
    """The part of the picture that some triangle shows."""
    blob = (app / f'scans-{name}.bin').read_bytes()
    size = struct.unpack('<I', blob[:4])[0]
    shown = Image.new('L', (wide, high))
    draw = ImageDraw.Draw(shown)
    for m in json.loads(blob[4:4 + size]).values():
        uv = np.frombuffer(blob, '<u2', m['vertices'] * 2, 4 + size + m['u']).reshape(-1, 2) / 65535 * [wide, high]
        corners = np.frombuffer(blob, '<u2', m['indices'], 4 + size + m['i']).reshape(-1, 3)
        for triangle in uv[corners]:
            draw.polygon([tuple(p) for p in triangle], fill=255)
    return shown


def spread(px, known):
    """Colours for the whole picture: averages of what is known, finest first."""
    if known.all() or min(known.shape) < 2:
        return px
    h, w = known.shape
    high, wide = h + h % 2, w + w % 2
    weight = np.zeros((high, wide), np.float32)
    weight[:h, :w] = known
    colour = np.zeros((high, wide, 3), np.float32)
    colour[:h, :w] = px * known[..., None]
    quads = lambda a: a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]
    n = quads(weight)
    small = spread(quads(colour) / np.maximum(n, 1)[..., None], n > 0)
    big = small.repeat(2, 0).repeat(2, 1)[:h, :w]
    return np.where(known[..., None], px, big)


def skin(name, px):
    """Pixels sure to be skin, from the colour picture."""
    high, wide = px.shape[:2]
    shown = np.asarray(pieces(name, wide, high)) > 0
    # Some triangles reach a little past the skin: black joined to a gap is gap.
    black, gap = px.max(2) < 16, ~shown
    grow = lambda a: np.asarray(Image.fromarray(a.astype('u1') * 255).filter(ImageFilter.MaxFilter(3))) > 0
    for _ in range(14):
        gap |= grow(gap) & black
    # The outermost pixels already carry some black, so they go too.
    return ~grow(grow(gap))


def heal(name):
    known = None
    for part, quality in (('color', 88), ('relief', 86), ('gloss', 88)):
        path = app / f'scan-{name}-{part}.webp'
        px = np.asarray(Image.open(path).convert('RGB'), np.float32)
        high, wide = px.shape[:2]
        if known is None:
            known = skin(name, px)
        k = known.shape[0] // high
        out = spread(px, known.reshape(high, k, wide, k).all((1, 3)))
        Image.fromarray(np.clip(out + .5, 0, 255).astype('u1')).save(path, quality=quality, method=6)
        print(part, wide, 'x', high, path.stat().st_size, 'bytes')


for name in sys.argv[1:]:
    heal(name)
