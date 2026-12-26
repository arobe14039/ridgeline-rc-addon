"""Packs the Kitchen's coffee cans, oranges and tires into one mesh file and
three shared pictures, in the same format as tools/build-kitchen-scans.mjs.

  python3 tools/build-kitchen-props.py <cache folder>      needs numpy, scipy, Pillow

Sources, downloaded when the cache lacks them:
  YCB Object and Model Set (CC BY 4.0): 002_master_chef_can, 017_orange
  Poly Haven (CC0): old_tyre
The YCB scans were lit by a ring of lamps, whose reflections are baked into
their pictures. This removes them, so the game's own light does the work.
The coffee can comes with a real brand's label: run tools/relabel.mjs after this.
"""
import io, json, os, sys, tarfile, urllib.request
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, maximum_filter, minimum_filter, median_filter

UNIT = .035                      # metres in one game unit
SIZE = 2048                      # the shared picture
CACHE = sys.argv[1] if len(sys.argv) > 1 else 'scans'
APP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ridgeline', 'app')
# Where each part sits in the picture: x, y, width, height.
SIDE, PEEL, TIRE, LID = (0, 0, 2048, 1024), (0, 1024, 1024, 512), (1024, 1024, 1024, 1024), (0, 1536, 512, 512)


def fetch(url, path):
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'asset-build/1.0'})) as r, open(path, 'wb') as f:
            f.write(r.read())
    return path


def ycb(name):
    file = f'{name}_google_64k.tgz'
    path = fetch('https://ycb-benchmarks.s3.amazonaws.com/data/google/' + file, os.path.join(CACHE, file))
    with tarfile.open(path) as tar:
        read = lambda part: tar.extractfile(f'{name}/google_64k/{part}').read()
        points, uvs, faces = [], [], []
        for line in read('textured.obj').decode().splitlines():
            kind, *rest = line.split() or ['']
            if kind == 'v': points.append(rest[:3])
            elif kind == 'vt': uvs.append(rest[:2])
            elif kind == 'f': faces.append([c.split('/')[:2] for c in rest])
        picture = np.asarray(Image.open(io.BytesIO(read('texture_map.png'))).convert('RGB'), np.float32)
    faces = np.array(faces, int) - 1
    return np.array(points, float), np.array(uvs, float), faces[..., 0], faces[..., 1], picture


def rasterize(corners, values, w, h):
    """Interpolates per-corner values over triangles given in pixels."""
    out = np.full((h, w, values.shape[-1]), np.nan, np.float32)
    for (a, b, c), v in zip(corners, values):
        x0, y0 = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)), 0).astype(int)
        x1, y1 = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)), [w - 1, h - 1]).astype(int)
        den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if x1 < x0 or y1 < y0 or abs(den) < 1e-12: continue
        x, y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        s = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den
        t = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den
        m = np.minimum(np.minimum(s, t), 1 - s - t) >= -1e-6
        out[y[m].astype(int), x[m].astype(int)] = (s[..., None] * v[0] + t[..., None] * v[1] + (1 - s - t)[..., None] * v[2])[m]
    return out


def fill(image, wrap=False):
    """Spreads known pixels into the unknown ones."""
    out, known = image.copy(), ~np.isnan(image[..., 0])
    mode = ['nearest', 'wrap' if wrap else 'nearest']
    for sigma in (1, 3, 9, 30, 120):
        if known.all(): break
        weight = gaussian_filter(known.astype(np.float32), sigma, mode=mode)
        blur = np.stack([gaussian_filter(np.where(known, out[..., k], 0), sigma, mode=mode) for k in range(out.shape[-1])], -1)
        m = ~known & (weight > 1e-3)
        out[m] = blur[m] / weight[m][:, None]
        known |= m
    return out


def look_up(picture, uv):
    h, w = picture.shape[:2]
    gone = np.isnan(uv[..., 0])
    uv = np.nan_to_num(uv)
    x, y = np.clip(uv[..., 0] * w - .5, 0, w - 1.01), np.clip((1 - uv[..., 1]) * h - .5, 0, h - 1.01)
    i, j = x.astype(int), y.astype(int)
    fx, fy = (x - i)[..., None], (y - j)[..., None]
    out = (picture[j, i] * (1 - fx) + picture[j, i + 1] * fx) * (1 - fy) + (picture[j + 1, i] * (1 - fx) + picture[j + 1, i + 1] * fx) * fy
    out[gone] = np.nan
    return out


def unwrap(u):
    """Moves triangles that cross the seam to one side of it."""
    return np.where((np.ptp(u, axis=1) > .5)[:, None] & (u < .5), u + 1, u)


def both_ends(corners, values, w):
    return np.concatenate([corners, corners - [w, 0]]), np.concatenate([values, values])


def relief(height, px, py):
    """Normals of a height field; px, py: size of a pixel in the same unit.
    Green points down the picture, along +v, as three.js reads it."""
    wide = np.concatenate([height[:, -1:], height, height[:, :1]], 1)
    dx = (wide[:, 2:] - wide[:, :-2]) / 2 / px
    dy = np.gradient(height, axis=0) / py
    n = np.stack([-dx, -dy, np.ones_like(dx)], -1)
    return (n / np.linalg.norm(n, axis=-1, keepdims=True) + 1) * 127.5


color = np.full((SIZE, SIZE, 3), 119, np.float32)
bump = np.full((SIZE, SIZE, 3), (128, 128, 255), np.float32)
gloss = np.full((SIZE, SIZE, 3), (255, 128, 0), np.float32)    # green: roughness, blue: metal
def paste(target, spot, image):
    x, y, w, h = spot
    target[y:y + h, x:x + w] = image
meshes = {}
def spin(profile, steps, uv):
    """A lathe about y. profile: [radius, height], outside first from the bottom."""
    n, a = len(profile), np.linspace(0, 2 * np.pi, steps + 1)
    r, y = np.array(profile, float).T
    pos = np.stack([np.outer(np.cos(a), r), np.tile(y, (steps + 1, 1)), np.outer(-np.sin(a), r)], -1).reshape(-1, 3)
    quads = [(j * n + i, (j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1) for j in range(steps) for i in range(n - 1)]
    return pos, np.array([uv(j / steps, i) for j in range(steps + 1) for i in range(n)]), np.array([t for a, b, c, d in quads for t in ((a, b, c), (a, c, d))])
def normals(pos, tri):
    """Smooth normals, shared across seams."""
    _, same = np.unique(np.round(pos, 5), axis=0, return_inverse=True)
    same = same.ravel()
    a, b, c = pos[tri].transpose(1, 0, 2)
    face, out = np.cross(b - a, c - a), np.zeros((same.max() + 1, 3))
    for k in range(3): np.add.at(out, same[tri[:, k]], face)
    out = out[same]
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-12)


# ---- Coffee can ------------------------------------------------------------------------
P, UV, F, FT, picture = ycb('002_master_chef_can')
P[:, :2] -= (P[:, :2].min(0) + P[:, :2].max(0)) / 2
tall, (_, _, W, H) = .140, SIDE
radius = np.hypot(P[:, 0], P[:, 1])
turn = np.arctan2(P[:, 1], P[:, 0]) / (2 * np.pi) % 1
wall = radius[F].min(1) > .0485
corners = np.stack([unwrap(turn[F]) * W, (1 - P[F][..., 2] / tall) * H], -1)[wall]
values = np.concatenate([UV[FT], radius[F][..., None]], -1)[wall]
baked = rasterize(*both_ends(corners, values, W), W, H)
label = fill(look_up(picture, baked[..., :2]), True)
shape = fill(baked[..., 2:], True)[..., 0]
# The front is printed twice. Lamps hit each copy elsewhere, so keep the darker.
def match(shift): return np.abs(label[250:850, 60:600] - np.roll(label, -shift, 1)[250:850, 60:600]).mean()
shift = min(range(900, 1000), key=match)
print('label repeats after', shift, 'pixels')
span = slice(0, 725)
other = np.roll(label, -shift, 1)
dark = np.where(label.sum(-1, keepdims=True) < other.sum(-1, keepdims=True), label, other)
clean = label.copy()
clean[118:868, span] = dark[118:868, span]
back = np.roll(clean, shift, 1)
clean[118:868, shift:shift + 725] = back[118:868, shift:shift + 725]
# What is left lies on plain ink: a grey veil added to blue or to near black.
r, g, b = np.moveaxis(clean, -1, 0)
light = clean.mean(-1)
blue = np.median(clean[130:200, 1500:1700].reshape(-1, 3), 0)
print('ink', blue)
near_print = maximum_filter(r, 5) > 142
veil_blue = (b - r > 45) & (b > 128) & (r < 138) & (g - r < 45) & ~near_print
veil_dark = (light < 105) & (b - r < 75) & (abs(r - g) < 26) & ~near_print
ink = np.zeros_like(clean); known = np.zeros(light.shape, bool)
ink[veil_blue], known[veil_blue] = blue, True
flat = np.stack([minimum_filter(median_filter(clean[..., k], 5), (3, 91)) for k in range(3)], -1)
inside = veil_dark & ~veil_blue
ink[inside], known[inside] = np.minimum(clean, flat + 6)[inside], True
excess = np.where(known, np.clip(light - ink.mean(-1), 0, None), np.nan)[..., None]
excess = gaussian_filter(fill(excess, True)[..., 0], .8)
keep = np.clip(1.25 - light / 190, 0, 1)
clean -= (excess * keep)[..., None]
clean[known] = ink[known] + (clean[known] - ink[known]) * .12
clean[:57] = label[:57]
# Glints and tears on plain blue: x, y, width, height.
for x, y, w, h in ((815, 240, 62, 185), (678, 262, 30, 32), (1626, 262, 30, 32), (1948, 385, 60, 30), (1948, 515, 60, 30), (1700, 390, 40, 18), (1700, 266, 34, 26), (1950, 262, 60, 32), (815, 655, 20, 25), (930, 515, 14, 30), (465, 970, 90, 24)):
    clean[y:y + h, x:x + w] = blue
label = np.clip(clean, 0, 255)
# The can below and the lid above: plain steel and milky plastic, no reflections.
y = (np.arange(H) + .5) / H * tall
z = tall - y
steel, plastic = z < .0042, z > .1322
label[steel] = (196, 198, 200)
label[plastic] = np.median(label[plastic], 0) * .35 + label[plastic] * .65
paste(color, SIDE, label)
wide = gaussian_filter(shape, (1.6, 3), mode=['nearest', 'wrap'])
wide -= gaussian_filter(wide, (60, 60), mode=['nearest', 'wrap'])
wide[steel | (z > .131)] = 0
paste(bump, SIDE, relief(np.clip(wide, -.0004, .0004), .102 * np.pi / W, tall / H))
paste(gloss, SIDE, np.where(steel[:, None, None], (255, 80, 255), np.where(plastic[:, None, None], (255, 105, 0), (255, 74, 40))))
# Lid, seen from above.
top = P[F][..., 2].min(1) > .128
flatten = lambda p: (p[..., :2] * [1, -1] / .108 + .5) * LID[2]
baked = rasterize(flatten(P[F])[top], np.concatenate([UV[FT], P[F][..., 2:]], -1)[top], LID[2], LID[3])
lid = fill(look_up(picture, baked[..., :2]))
holes = (lid.max(-1) < 95)
lid[maximum_filter(holes, 7)] = np.nan
lid = fill(lid)
far = np.hypot(*np.meshgrid(*[(np.arange(LID[2]) + .5) / LID[2] * .108 - .054] * 2)) > .0490
lid[far] = np.median(lid[~far], 0)
paste(color, LID, lid)
high = gaussian_filter(fill(baked[..., 2:])[..., 0], 1.6)
paste(bump, LID, relief(np.where(far, .1385, high), .108 / LID[2], .108 / LID[2]))
paste(gloss, LID, (255, 100, 0))
for k in range(0, 52, 4):
    m = (P[:, 2] > .125) & (abs(radius - k / 1000) < .002)
    print('lid', k, 'mm', np.round(np.median(P[m, 2]) if m.any() else 0, 4), end='; ')
print()
profile = [(.0490, 0), (.0508, .0006), (.0511, .0020), (.0507, .0034), (.0499, .0044), (.0500, .068), (.0500, .1312), (.0511, .1322), (.0513, .1350), (.0512, .1382), (.0504, .1398), (.0490, .1400), (.0474, .1396), (.0462, .1376), (.0440, .1370), (0, .1370)]
def can_uv(t, i):
    r, h = profile[i]
    if i < 10: return ((SIDE[0] + 1 + t * (W - 2)) / SIZE, (SIDE[1] + np.clip((1 - h / tall) * H, 3, H - 3)) / SIZE)
    a = t * 2 * np.pi
    return tuple((np.array([np.cos(a), -np.sin(a)]) * min(r, .0495) / .108 + .5) * LID[2:] / SIZE + np.array(LID[:2]) / SIZE)
# The side and the lid use different parts of the picture, so they split at the rim.
side, rim = profile[:11], profile[10:]
pos1, uv1, tri1 = spin(side, 56, lambda t, i: ((1 + t * (W - 2)) / SIZE, np.clip((1 - side[i][1] / tall) * H, 3, H - 3) / SIZE))
pos2, uv2, tri2 = spin(rim, 56, lambda t, i: can_uv(t, i + 10))
meshes['coffee'] = [np.concatenate([pos1, pos2]) / UNIT, np.concatenate([uv1, uv2]), np.concatenate([tri1, tri2 + len(pos1)])]

# ---- Orange ----------------------------------------------------------------------------
P, UV, F, FT, picture = ycb('017_orange')
P -= (P.min(0) + P.max(0)) / 2
P = P[:, [0, 2, 1]] * [1, -1, 1]                      # stem up
stem = np.array([.0014, .0352, -.0017]); stem /= np.linalg.norm(stem)
axis = np.cross(stem, [0, 1, 0]); s, c = np.linalg.norm(axis), stem[1]; axis /= s
K = np.array([[0, -axis[2], axis[1]], [axis[2], 0, -axis[0]], [-axis[1], axis[0], 0]])
P = P @ (np.eye(3) + s * K + (1 - c) * K @ K).T
_, _, W, H = PEEL
radius = np.linalg.norm(P, axis=1)
east, down = np.arctan2(-P[:, 2], P[:, 0]) / (2 * np.pi) % 1, np.arccos(P[:, 1] / radius) / np.pi
u, v = unwrap(east[F]), down[F]
corners = np.stack([u * W, v * H], -1)
baked = rasterize(*both_ends(corners, np.concatenate([UV[FT], radius[F][..., None]], -1), W), W, H)
baked[..., 2:] = fill(baked[..., 2:], True)
peel = fill(look_up(picture, baked[..., :2]), True)
# Lamps add white to the peel, and peel itself has almost no blue.
r, g, b = np.moveaxis(peel, -1, 0)
green = np.clip((g - r + 40) / 60, 0, 1)
floor_b = np.minimum(b, 14 + .08 * g)
white = np.clip((b - floor_b) / (255 - floor_b), 0, .8) * (1 - green)
peel = (peel - white[..., None] * 255) / (1 - white[..., None])
even = gaussian_filter(peel, (40, 40, 0), mode=['nearest', 'wrap', 'nearest'])
rows = np.arange(H) / H
body = np.clip((rows - .1) / .08, 0, 1)[:, None, None]
mean = np.median(peel[H // 4:3 * H // 4].reshape(-1, 3), 0)
peel = peel - (even - (mean * .55 + even * .45)) * body
# The scan's lamps were dim and cool; daylight shows a yellower peel.
peel = peel * [1.14, 1.5, 1.2]
# The stem button of a fresh orange is a dull olive, not bottle green.
grey = peel.mean(-1, keepdims=True)
peel = peel * (1 - green[..., None]) + grey * np.array([1.28, 1.24, .62]) * green[..., None]
# Pores: oil glands about 1 mm apart over the whole peel, too fine for the scan.
rng = np.random.default_rng(7)
lat = np.arccos(1 - 2 * (np.arange(15000) + .5) / 15000)
lon = (np.arange(15000) * 2.399963 + rng.normal(0, .012, 15000)) % (2 * np.pi)
lat += rng.normal(0, .009, 15000)
pores = np.zeros((H, W), np.float32)
R = .0365
for a, o, size in zip(lat, lon, rng.uniform(.00030, .00052, 15000)):
    cy, cx, ry = a / np.pi * H, o / (2 * np.pi) * W, size * 2.4 / (R * np.pi) * H
    rx = min(ry / max(np.sin(a), .02), W / 2 - 1)
    ys = np.arange(max(0, int(cy - ry)), min(H, int(cy + ry) + 2)); xs = np.arange(int(cx - rx), int(cx + rx) + 2)
    d = (((ys + .5 - cy) / ry)[:, None] ** 2 + ((xs + .5 - cx) / rx)[None] ** 2) * 2.4 ** 2 / 2
    spot = np.exp(-d); view = np.ix_(ys, xs % W)
    pores[view] = np.maximum(pores[view], spot)
pores *= 1 - green
peel *= (1 - .06 * pores)[..., None] * np.array([1, .97, .9]) ** pores[..., None]
paste(color, PEEL, np.clip(peel, 0, 255))
shape = baked[..., 2]
smooth = gaussian_filter(shape, (1.5, 2), mode=['nearest', 'wrap'])
lean = np.maximum(np.sin((np.arange(H) + .5) / H * np.pi), .05)[:, None]
paste(bump, PEEL, relief(smooth - gaussian_filter(smooth, (14, 14), mode=['nearest', 'wrap']) - .00015 * pores, lean * 2 * np.pi * R / W, np.pi * R / H))
paste(gloss, PEEL, np.stack([np.full((H, W), 255), 96 + 60 * pores + 70 * green, np.zeros((H, W))], -1))
across, along = 56, 34
low = gaussian_filter(shape, (5, 5), mode=['nearest', 'wrap'])
pos, uvs, tri = [], [], []
for j in range(along + 1):
    t = (1 - np.cos(j / along * np.pi)) / 2 * .4 + j / along * .6
    for i in range(across + 1):
        q = low[min(H - 1, int(t * H)), int(i / across * W) % W] if 0 < j < along else low[0 if j == 0 else H - 1].mean()
        a = i / across * 2 * np.pi
        pos.append([q * np.sin(t * np.pi) * np.cos(a), q * np.cos(t * np.pi), -q * np.sin(t * np.pi) * np.sin(a)])
        uvs.append([(PEEL[0] + 1 + i / across * (W - 2)) / SIZE, (PEEL[1] + np.clip(t * H, 1, H - 1)) / SIZE])
for j in range(along):
    for i in range(across):
        a = j * (across + 1) + i; b = a + across + 1
        if j: tri.append((a, b, a + 1))
        if j < along - 1: tri.append((b, b + 1, a + 1))
pos = np.array(pos)
# Radius 1 on average, so it matches the ball the physics rolls.
meshes['orange'] = [pos / np.linalg.norm(pos, axis=1).mean(), np.array(uvs), np.array(tri)]

# ---- Tire ------------------------------------------------------------------------------
spec = json.load(open(fetch('https://api.polyhaven.com/files/old_tyre', os.path.join(CACHE, 'old_tyre', 'files.json'))))['gltf']['2k']['gltf']
folder = os.path.join(CACHE, 'old_tyre')
gltf = json.load(open(fetch(spec['url'], os.path.join(folder, 'old_tyre.gltf'))))
for part, entry in spec['include'].items(): fetch(entry['url'], os.path.join(folder, part))
data = open(os.path.join(folder, gltf['buffers'][0]['uri']), 'rb').read()
def read(i):
    a = gltf['accessors'][i]; view = gltf['bufferViews'][a['bufferView']]
    kind, n = {5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']], {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    return np.frombuffer(data, kind, a['count'] * n, view.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
prim = gltf['meshes'][0]['primitives'][0]
pos, uv, tri = read(prim['attributes']['POSITION']).astype(float), read(prim['attributes']['TEXCOORD_0']), read(prim['indices']).reshape(-1, 3)
nor = read(prim['attributes']['NORMAL']).astype(float)
pick = lambda name: np.asarray(Image.open(os.path.join(folder, 'textures', f'old_tyre_{name}_2k.jpg')).convert('RGB').resize(TIRE[2:], Image.LANCZOS), np.float32)
paste(color, TIRE, np.clip(pick('diff') * 1.35 + 5, 0, 255))
paste(bump, TIRE, pick('nor_gl') * [1, -1, 1] + [0, 255, 0])
paste(gloss, TIRE, pick('arm') * [0, 1, 0] + [255, 0, 0])
flat = lambda p: p[:, [0, 2, 1]] * [1, 1, -1]            # axle upright
pos = flat(pos); pos[:, 1] -= pos[:, 1].min()
print('tire uv', uv.min(0), uv.max(0), 'size', np.ptp(pos, axis=0))
uv = np.clip(uv, .001, .999) * TIRE[2:] / SIZE + np.array(TIRE[:2]) / SIZE
meshes['tire'] = [pos / .3, uv, tri, flat(nor)]           # radius 1

# ---- Write -----------------------------------------------------------------------------
head, blobs, offset = {}, [], 0
def put(array):
    global offset
    data = array.tobytes(); data += b'\0' * (-len(data) % 4)
    blobs.append(data); offset += len(data)
    return offset - len(data)
for name, (pos, uv, tri, *rest) in meshes.items():
    nor = rest[0] if rest else normals(pos, tri)
    size = np.abs(pos).max(0)
    assert len(pos) < 65536 and (nor * pos)[:].sum() > 0, name
    head[name] = dict(size=[round(float(v), 5) for v in size], vertices=len(pos), indices=tri.size,
                      p=put(np.round(pos / size * 32767).astype('<i2')), n=put(np.round(nor * 127).astype('i1')),
                      u=put(np.round(uv * 65535).astype('<u2')), i=put(tri.astype('<u2')))
    print(name, len(tri), 'triangles', np.ptp(pos, axis=0).round(3))
text = json.dumps(head, separators=(',', ':')).encode(); text += b' ' * (-(len(text)) % 4)
with open(os.path.join(APP, 'scans-pantry.bin'), 'wb') as f: f.write(len(text).to_bytes(4, 'little') + text + b''.join(blobs))
for name, image, size, quality in (('color', color, SIZE, 84), ('relief', bump, SIZE, 78), ('gloss', gloss, SIZE // 4, 80)):
    out = os.path.join(APP, f'scan-pantry-{name}.webp')
    Image.fromarray(np.clip(image, 0, 255).astype(np.uint8)).resize((size, size), Image.LANCZOS).save(out, quality=quality, method=6)
    print(os.path.basename(out), os.path.getsize(out) >> 10, 'KB')
