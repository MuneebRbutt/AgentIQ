# Render DOT with TB and LR; pick the layout + page orientation that prints largest.
# Portrait box 6.0 x 8.6 in, landscape box 9.4 x 5.5 in (points). Records the choice in layout.json.
import subprocess, re, sys, json, os
BOXES = {'portrait': (432, 620), 'landscape': (677, 396)}
def size(src):
    svg = subprocess.run(['dot','-Tsvg'], input=src, capture_output=True, text=True, check=True).stdout
    w, h = map(float, re.search(r'viewBox="[\d.]+ [\d.]+ ([\d.]+) ([\d.]+)"', svg).groups())
    return svg, w, h
db = json.load(open('layout.json')) if os.path.exists('layout.json') else {}
for path in sys.argv[1:]:
    base = open(path).read(); best = None
    dirs = ('TB','LR') if 'rankdir=' in base else (None,)
    for r in dirs:
        src = re.sub(r'rankdir=\w+', f'rankdir={r}', base) if r else base
        svg, w, h = size(src)
        for o,(bw,bh) in BOXES.items():
            sc = min(bw/w, bh/h) * (0.97 if o=='landscape' else 1)  # mild preference for portrait
            if best is None or sc > best[0]: best = (sc, r, o, svg, src, w, h)
    # prefer portrait when it is already readable (fewer landscape pages)
    port = None
    for r in dirs:
        src2 = re.sub(r'rankdir=\w+', f'rankdir={r}', base) if r else base
        svg2, w2, h2 = size(src2); sc2 = min(432/w2, 620/h2)
        if port is None or sc2 > port[0]: port = (sc2, r, 'portrait', svg2, src2, w2, h2)
    if port[0]*11 >= 6.5: best = port
    sc, r, o, svg, src, w, h = best
    open(path,'w').write(src); open(path[:-4]+'.svg','w').write(svg)
    db[os.path.basename(path)[:-4]] = o
    print(f'{path}: {r} {o} {w:.0f}x{h:.0f}pt -> 11pt prints as {11*sc:.1f}pt')
json.dump(db, open('layout.json','w'), indent=1)
