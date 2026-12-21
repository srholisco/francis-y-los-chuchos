"""Utilidades para armar pisos (salas, pasillos, dispersión de enemigos) y validar que todo sea alcanzable."""
import random

class Fl:
    def __init__(s, w, h, seed=1):
        s.w, s.h = w, h; s.g = [['#'] * w for _ in range(h)]; s.r = random.Random(seed)
    def room(s, x0, y0, x1, y1, ch='.'):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): s.g[y][x] = ch
    def put(s, x, y, ch): s.g[y][x] = ch
    def many(s, pts, ch):
        for x, y in pts: s.put(x, y, ch)
    def wallv(s, x, y0, y1):
        for y in range(y0, y1 + 1): s.g[y][x] = '#'
    def find(s, chs): return [(x, y) for y in range(s.h) for x in range(s.w) if s.g[y][x] in chs]
    def walk(s, x, y): return 0 <= x < s.w and 0 <= y < s.h and s.g[y][x] not in '#co'
    def flood(s, sx, sy):
        seen = {(sx, sy)}; q = [(sx, sy)]
        while q:
            x, y = q.pop()
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                n = (x + dx, y + dy)
                if n not in seen and s.walk(*n): seen.add(n); q.append(n)
        return seen
    def connected(s):
        wk = [(x, y) for y in range(s.h) for x in range(s.w) if s.walk(x, y)]
        return len(s.flood(*wk[0])) == len(wk)
    def scatter(s, ch, n, mind=8):
        sp = s.find('Pv^')
        cands = []
        reach = s.flood(*sp[0]) if sp else set()
        for (x, y) in reach:
            if s.g[y][x] != '.': continue
            if any(s.g[y + dy][x + dx] in '#d' for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): continue
            if any(abs(x - a) + abs(y - b) < mind for a, b in sp): continue
            cands.append((x, y))
        cands.sort(); s.r.shuffle(cands)
        for i in range(n):
            x, y = cands.pop(); s.g[y][x] = ch
            cands = [c for c in cands if abs(c[0] - x) + abs(c[1] - y) > 2]
    def rows(s): return [''.join(r) for r in s.g]

def hall(w, h, seed, div=(), pillars=0, crates=0, barrels=0):
    for att in range(200):
        f = Fl(w, h, seed + att * 101); f.room(1, 1, w - 2, h - 2)
        for x in div:
            f.wallv(x, 1, h - 2); f.put(x, h // 3, 'd'); f.put(x, 2 * h // 3, 'd')
        for _ in range(pillars):
            x, y = f.r.randint(4, w - 5), f.r.randint(3, h - 4)
            if f.g[y][x] == '.': f.put(x, y, '#')
        for _ in range(crates):
            x, y = f.r.randint(4, w - 6), f.r.randint(3, h - 4); L = f.r.randint(2, 3); hz = f.r.random() < .5
            for k in range(L):
                xx, yy = (x + k, y) if hz else (x, min(y + k, h - 3))
                if f.g[yy][xx] == '.': f.put(xx, yy, 'c')
        for _ in range(barrels):
            x, y = f.r.randint(3, w - 4), f.r.randint(2, h - 3)
            if f.g[y][x] == '.' and all(f.g[y + dy][x + dx] == '.' for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): f.put(x, y, 'o')
        if f.connected(): return f
    raise Exception('hall no conectado')

def offices(w, seed, n=3, h=14):
    f = Fl(w, h, seed); rw = (w - 2 - (n - 1)) // n; xs = []
    for i in range(n):
        x0 = 1 + i * (rw + 1); x1 = x0 + rw - 1 if i < n - 1 else w - 2; xs.append((x0, x1))
    f.room(1, 6, w - 2, 8)
    for i, (x0, x1) in enumerate(xs):
        f.room(x0, 1, x1, 4); f.room(x0, 10, x1, h - 2)
        mid = (x0 + x1) // 2; f.put(mid, 5, 'd'); f.put(mid, 9, 'd')
        if i < n - 1: f.put(x1 + 1, 2, 'd'); f.put(x1 + 1, 11, 'd')
    return f

def validate(name, floors):
    chars = [f.find('PXEKGSMBRHCZ') for f in floors]
    # pares de escaleras
    link = {}
    for fi in range(len(floors) - 1):
        ups = sorted([(y, x) for x, y in floors[fi].find('^')]); downs = sorted([(y, x) for x, y in floors[fi + 1].find('v')])
        assert len(ups) == len(downs), (name, 'escaleras desparejas', fi, ups, downs)
        for (uy, ux), (dy, dx) in zip(ups, downs): link[(fi, ux, uy)] = (fi + 1, dx, dy); link[(fi + 1, dx, dy)] = (fi, ux, uy)
    start = [(fi, x, y) for fi, f in enumerate(floors) for x, y in f.find('P')]
    assert len(start) == 1, (name, 'P', start)
    seen = set(); q = [start[0]]; seen.add(start[0])
    while q:
        fi, x, y = q.pop(); f = floors[fi]
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (fi, x + dx, y + dy)
            if n not in seen and f.walk(x + dx, y + dy): seen.add(n); q.append(n)
        if (fi, x, y) in link and link[(fi, x, y)] not in seen: seen.add(link[(fi, x, y)]); q.append(link[(fi, x, y)])
    bad = []; ne = 0
    for fi, f in enumerate(floors):
        for y in range(f.h):
            for x in range(f.w):
                c = f.g[y][x]
                if c in 'EKGSMBRHCZpkibsmrhg^vXyP' and (fi, x, y) not in seen: bad.append((fi, x, y, c))
                if c in 'EKGSMBRHCZ': ne += 1
    assert not bad, (name, 'inalcanzable', bad)
    print(f'{name}: pisos={len(floors)} enemigos={ne} OK')

