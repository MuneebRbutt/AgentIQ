# Minimal SVG drawing helpers in the AgentIQ diagram style (attribute-only SVG, no CSS).
import html
BLUE='#1565C0'; FILL='#E3F2FD'; FONT='DejaVu Sans, Verdana, Arial, sans-serif'
class Svg:
    def __init__(s, w, h):
        s.w, s.h, s.el = w, h, []
        s.el.append(f'<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="{BLUE}"/></marker>'
                    f'<marker id="open" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10" fill="none" stroke="{BLUE}" stroke-width="1.5"/></marker></defs>')
    def text(s, x, y, t, size=13, anchor='middle', bold=False, italic=False, color='#000', underline=False):
        lines = t.split('\n'); lh = size*1.25; y0 = y - (len(lines)-1)*lh/2
        for i,l in enumerate(lines):
            s.el.append(f'<text x="{x}" y="{y0+i*lh+size*0.35:.1f}" font-family="{FONT}" font-size="{size}" text-anchor="{anchor}"'
                        f'{" font-weight=\"bold\"" if bold else ""}{" font-style=\"italic\"" if italic else ""}{" text-decoration=\"underline\"" if underline else ""} fill="{color}">{html.escape(l)}</text>')
    def box(s, x, y, w, h, t='', fill=FILL, stroke=BLUE, r=6, size=13, bold=False, dash=False, sw=1.5, underline=False):
        s.el.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{" stroke-dasharray=\"6 4\"" if dash else ""}/>')
        if t: s.text(x+w/2, y+h/2, t, size, bold=bold, underline=underline)
    def band(s, x, y, w, h, title, fill, stroke, size=15):
        s.el.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{fill}" stroke="{stroke}" stroke-width="1.5"/>')
        s.text(x+12, y+16, title, size, anchor='start', bold=True)
    def cyl(s, x, y, w, h, t, size=13):
        e=10
        s.el.append(f'<path d="M{x},{y+e} a{w/2},{e} 0 0,0 {w},0 a{w/2},{e} 0 0,0 {-w},0 v{h-2*e} a{w/2},{e} 0 0,0 {w},0 v{-(h-2*e)}" fill="{FILL}" stroke="{BLUE}" stroke-width="1.5"/>')
        s.text(x+w/2, y+h/2+e/2, t, size)
    def line(s, pts, arrow=True, dash=False, color=BLUE, sw=1.5, start=False, marker='arr'):
        d=' '.join(f'{"M" if i==0 else "L"}{p[0]},{p[1]}' for i,p in enumerate(pts))
        s.el.append(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{sw}"{" stroke-dasharray=\"6 4\"" if dash else ""}'
                    f'{f" marker-end=\"url(#{marker})\"" if arrow else ""}{f" marker-start=\"url(#{marker})\"" if start else ""}/>')
    def save(s, path, title=None):
        out=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{s.w}" height="{s.h}" viewBox="0 0 {s.w} {s.h}">', f'<rect width="{s.w}" height="{s.h}" fill="white"/>']
        if title: out.append(f'<text x="{s.w/2}" y="30" font-family="{FONT}" font-size="20" font-weight="bold" text-anchor="middle">{html.escape(title)}</text>')
        open(path,'w').write('\n'.join(out+s.el+['</svg>']))
