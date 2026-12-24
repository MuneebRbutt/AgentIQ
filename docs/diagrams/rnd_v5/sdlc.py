"""Iterative and incremental SDLC diagram (no title inside the canvas)."""
import math
from arch import tx, save, FONT, INK, MUTED

W, H = 1000, 462
b = ('<defs>'
     '<marker id="ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
     '<path d="M0,0 L10,5 L0,10 z" fill="#475569"/></marker>'
     '<marker id="ahb" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
     '<path d="M0,0 L10,5 L0,10 z" fill="#2563EB"/></marker>'
     '<filter id="sh" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.6" '
     'flood-color="#0F172A" flood-opacity="0.12"/></filter></defs>')

# ---------------- left: the cycle every increment follows
CX, CY, R = 262, 228, 150
PH = [("Requirement\nrefinement", "#DBEAFE", "#3B82F6", 180),
      ("Design", "#E0E7FF", "#6366F1", 270),
      ("Implementation", "#D1FAE5", "#10B981", 360),
      ("Testing", "#FEF3C7", "#F59E0B", 450)]
b += f'<circle cx="{CX}" cy="{CY}" r="{R}" fill="none" stroke="#E2E8F0" stroke-width="18"/>'
NW, NH = 176, 62
def pt(a, r=R): return CX + r*math.cos(math.radians(a)), CY + r*math.sin(math.radians(a))
# arcs between phases (clockwise), drawn outside the boxes
for k in range(4):
    a1 = PH[k][3] + 31; a2 = PH[k][3] + 90 - 31
    x1, y1 = pt(a1); x2, y2 = pt(a2)
    b += (f'<path d="M{x1:.1f},{y1:.1f} A{R},{R} 0 0 1 {x2:.1f},{y2:.1f}" fill="none" stroke="#475569" '
          f'stroke-width="2.4" marker-end="url(#ah)"/>')
for name, fill, st, a in PH:
    x, y = pt(a)
    b += (f'<rect x="{x-NW/2:.1f}" y="{y-NH/2:.1f}" width="{NW}" height="{NH}" rx="14" fill="{fill}" stroke="{st}" '
          f'stroke-width="2" filter="url(#sh)"/>')
    b += tx(x, y + 6, name, 18, 600, INK, lh=21)
b += f'<circle cx="{CX}" cy="{CY}" r="58" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>'
b += tx(CX, CY + 5, "Each\nincrement", 17, 600, MUTED, lh=21)

# ---------------- connector: each tested increment is integrated into the growing system
tx_, ty_ = pt(90)
BX = 548
b += (f'<path d="M{tx_ + NW/2},{ty_} H{BX - 6}" fill="none" stroke="#2563EB" stroke-width="2.6" marker-end="url(#ahb)"/>')
b += tx((tx_ + NW/2 + BX)/2, ty_ - 16, "integrate", 15.5, 600, "#2563EB")
# ---------------- right: the six increments, building up the system
INC = ["Requirements and profile schema", "Individual specialist agents", "Orchestrator integration",
       "Voice and messaging channels", "Cross-domain configuration and testing", "Evaluation against the baselines"]
X0, Y0, CH, GAP, STEP = 566, 22, 56, 16, 18
CWID = 405
for i, lab in enumerate(INC):
    x = X0 + i*STEP; y = Y0 + i*(CH + GAP)
    shade = ["#EFF6FF", "#EEF2FF", "#F0FDF4", "#FFFBEB", "#FDF2F8", "#F5F3FF"][i]
    edge = ["#93C5FD", "#A5B4FC", "#86EFAC", "#FCD34D", "#F9A8D4", "#C4B5FD"][i]
    b += (f'<rect x="{x}" y="{y}" width="{CWID}" height="{CH}" rx="12" fill="{shade}" stroke="{edge}" stroke-width="1.6" '
          f'filter="url(#sh)"/>')
    b += f'<circle cx="{x+30}" cy="{y+CH/2}" r="17" fill="#1E3A8A"/>'
    b += tx(x + 30, y + CH/2 + 6, str(i + 1), 17, 700, "#FFFFFF").replace("dominant-baseline=\"central\"", "dominant-baseline=\"middle\"")
    b += tx(x + 60, y + CH/2 + 6, lab, 17.5, 500, INK, anchor="start")
    if i < len(INC) - 1:
        b += (f'<path d="M{x+30},{y+CH} V{y+CH+GAP+STEP*0}" stroke="#94A3B8" stroke-width="1.8" fill="none" '
              f'marker-end="url(#ah)" transform="translate({STEP/2},0)"/>')
yb1, yb2 = Y0 + 6, Y0 + 5*(CH + GAP) + CH - 6
b += f'<path d="M{BX + 8},{yb1} H{BX} V{yb2} H{BX + 8}" fill="none" stroke="#2563EB" stroke-width="2.4"/>'
# feedback loop on the right edge
fx = X0 + 5*STEP + CWID + 26
ytop, ybot = Y0 + CH/2, Y0 + 5*(CH + GAP) + CH/2
b += (f'<path d="M{fx-20},{ybot} H{fx} V{ytop} H{X0 + CWID + 8}" fill="none" stroke="#2563EB" stroke-width="2" '
      f'stroke-dasharray="7 5" marker-end="url(#ahb)"/>')
b += (f'<text x="{fx+18}" y="{(ytop+ybot)/2}" transform="rotate(-90 {fx+18} {(ytop+ybot)/2})" text-anchor="middle" '
      f'dominant-baseline="central" font-family="{FONT}" font-size="15.5" font-weight="600" fill="#2563EB">'
      f'feedback refines earlier increments</text>')
save("sdlc", fx + 34, H, b)
print("sdlc ok", fx + 34)
