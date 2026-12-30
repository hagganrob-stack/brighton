"""Bake data/basemap.json (coast, roads, parks, rail, piers) from an Overpass JSON extract.

Usage: python3 scripts/basemap.py overpass.json
Source: OpenStreetMap contributors (ODbL). Every map that uses this file must carry the attribution.
Coordinates are integers: metres-ish units on a 0..W grid (see frame below), delta-encoded per line.
"""
import json, math, sys

S, W_, N, E = 50.788, -0.250, 50.878, -0.025
K = math.cos(math.radians(50.83))
UNIT = 0.00002  # about 2.2 m
def pt(g): return (round((g['lon'] - W_) * K / UNIT), round((N - g['lat']) / UNIT))
W = round((E - W_) * K / UNIT); H = round((N - S) / UNIT)

def rdp(p, e):
    if len(p) < 3: return p
    (x1, y1), (x2, y2) = p[0], p[-1]
    d = math.hypot(x2 - x1, y2 - y1); best = (0, 0)
    for i in range(1, len(p) - 1):
        x, y = p[i]
        q = abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / d if d else math.hypot(x - x1, y - y1)
        if q > best[0]: best = (q, i)
    return rdp(p[:best[1] + 1], e)[:-1] + rdp(p[best[1]:], e) if best[0] > e else [p[0], p[-1]]

def join(lines):
    """Join ways that share end points, so there are fewer, longer lines."""
    lines = [l for l in lines if len(l) > 1]; ends = {}
    out = []; used = set()
    for i, l in enumerate(lines):
        ends.setdefault(l[0], []).append(i); ends.setdefault(l[-1], []).append(i)
    for i in range(len(lines)):
        if i in used: continue
        used.add(i); cur = list(lines[i])
        for side in (1, 0):
            while True:
                e = cur[-1] if side else cur[0]
                c = [j for j in ends.get(e, []) if j not in used]
                if not c: break
                j = c[0]; used.add(j); n = lines[j]
                if side: cur += (n if n[0] == e else n[::-1])[1:]
                else: cur = (n if n[-1] == e else n[::-1])[:-1] + cur
        out.append(cur)
    return out

def enc(l):
    o = [l[0][0], l[0][1]]
    for a, b in zip(l, l[1:]): o += [b[0] - a[0], b[1] - a[1]]
    return o

G = {k: [] for k in ('coast', 'major', 'mid', 'minor', 'rail', 'park', 'pier')}
for e in json.load(open(sys.argv[1]))['elements']:
    t = e.get('tags', {}); g = [pt(p) for p in e.get('geometry', [])]
    if len(g) < 2: continue
    h = t.get('highway')
    if t.get('natural') == 'coastline': G['coast'].append(g)
    elif t.get('man_made') in ('pier', 'breakwater'): G['pier'].append(g)
    elif t.get('railway'): G['rail'].append(g)
    elif t.get('leisure') or t.get('landuse'):
        a = abs(sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(g, g[1:] + g[:1]))) / 2
        if a > 900: G['park'].append(g)
    elif h and h.split('_')[0] in ('motorway', 'trunk', 'primary'): G['major'].append(g)
    elif h in ('secondary', 'tertiary'): G['mid'].append(g)
    elif h: G['minor'].append(g)
TOL = dict(coast=1.5, major=1.2, mid=1.5, minor=2.2, rail=2, park=2.5, pier=1)
out = {'w': W, 'h': H, 'west': W_, 'north': N, 'k': round(K / UNIT, 3), 'ky': round(1 / UNIT)}
for k, v in G.items():
    lines = v if k in ('park', 'pier') else join(v)
    out[k] = [enc(rdp(l, TOL[k])) for l in lines]
    print(k, len(v), '->', len(out[k]), 'pts', sum(len(l) // 2 for l in out[k]))
json.dump(out, open('data/basemap.json', 'w'), separators=(',', ':'))
print('size', W, H)
for l in sorted(join(G['coast']), key=len)[-3:]: print('coast', len(l), l[0], l[-1])
