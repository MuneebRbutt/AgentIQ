"""WBS and Gantt chart in the layout of the sample templates (v5). No title text inside the canvases."""
import textwrap
from arch import tx, save, esc, FONT, INK, MUTED  # helpers only (arch.py re-runs its own diagrams on import)

# ------------------------------------------------------------------ Work Breakdown Structure
from PIL import ImageFont
_F = {w: '/usr/share/fonts/opentype/inter/Inter-%s.otf' % w for w in ('Regular', 'SemiBold', 'Bold')}
def mwrap(s, size, weight, maxw):
    f = ImageFont.truetype(_F[weight], int(round(size * 10)))
    L = lambda t: f.getlength(t) / 10 * (1.03 if weight == 'Regular' else 1.0)
    out, cur = [], ''
    for wd in s.split():
        t = (cur + ' ' + wd).strip()
        if L(t) <= maxw or not cur: cur = t
        else: out.append(cur); cur = wd
    out.append(cur)
    for l in out: assert L(l) <= maxw + 0.5, (l, L(l), maxw)
    return out

WPS = [
    ("WP1", "Project Setup", True, ["Repository and environment", "Docker Compose services", "Database schema and migrations",
                                    "Business profile schema"]),
    ("WP2", "Supervisor Orchestrator", True, ["Intent detection", "Subtask planning", "LangGraph state graph",
                                              "Clarification and hand-off"]),
    ("WP3", "Booking and Follow-Up Agents", True, ["Availability checker", "Read-back and confirm", "Change and cancel",
                                                   "Follow-up worker"]),
    ("WP4", "Knowledge Agent (RAG)", True, ["Text extraction and chunking", "Local embeddings", "ChromaDB retrieval",
                                            "Grounded answers"]),
    ("WP5", "Sentiment and Complaint Agent", True, ["DistilBERT classifier", "Escalation rules", "Operator alerts"]),
    ("WP6", "Voice and Messaging Channels", True, ["Twilio voice webhooks", "Speech recognition and synthesis",
                                                  "SMS channel", "Email channel"]),
    ("WP7", "Operator Dashboard", True, ["Login and tenancy", "Profile settings", "Test console",
                                         "Monitoring and analytics"]),
    ("WP8", "Evaluation and Reporting", False, ["Unit and integration tests", "Scenarios and baselines",
                                                "Usability study kit", "Latency tests", "Mid and final reports"]),
]
W = 1000; N = len(WPS); G = 9; CW = (W - 8 - G*(N-1)) / N
FS_H, FS_C = 16.5, 15.5
LH_H, LH_C = FS_H*1.22, FS_C*1.22
LINE = 'stroke="#3F3F46" stroke-width="1.4" fill="none"'
GREEN, GREEN_S, GREY, GREY_S, CHILD = "#B7DDA0", "#5E9C3F", "#E4E4E7", "#8A8A93", "#E9ECEF"
IND, KX = 6, 13
hdr_lines = [[wp] + mwrap(name, FS_H, 'SemiBold', CW - 10) for wp, name, _, _ in WPS]
HH = max(len(l) for l in hdr_lines) * LH_H + 16
ROOT_W, ROOT_H, ROOT_Y = 330, 56, 6
BUS_Y = ROOT_Y + ROOT_H + 22
HY = BUS_Y + 18
b = ""
b += f'<rect x="{W/2-ROOT_W/2}" y="{ROOT_Y}" width="{ROOT_W}" height="{ROOT_H}" rx="4" fill="#1F4E79" stroke="#163A5A" stroke-width="1.4"/>'
b += tx(W/2, ROOT_Y + ROOT_H/2, "AgentIQ\nAI Calling Agent for SMBs", 17.5, 600, "#FFFFFF", lh=21)
b += f'<path d="M{W/2},{ROOT_Y+ROOT_H} V{BUS_Y}" {LINE}/>'
x0 = 4
b += f'<path d="M{x0+CW/2},{BUS_Y} H{x0+(N-1)*(CW+G)+CW/2}" {LINE}/>'
bottom = 0
for i, (wp, name, done, kids) in enumerate(WPS):
    x = x0 + i*(CW + G); cx = x + CW/2
    b += f'<path d="M{cx},{BUS_Y} V{HY}" {LINE}/>'
    fill, st = (GREEN, GREEN_S) if done else (GREY, GREY_S)
    b += f'<rect x="{x}" y="{HY}" width="{CW}" height="{HH}" rx="3" fill="{fill}" stroke="{st}" stroke-width="1.4"/>'
    hl = hdr_lines[i]
    y0 = HY + HH/2 - (len(hl)-1)*LH_H/2
    for k, l in enumerate(hl):
        b += (f'<text x="{cx:.1f}" y="{y0+k*LH_H:.1f}" text-anchor="middle" dominant-baseline="central" font-family="{FONT}" '
              f'font-size="{FS_H}" font-weight="{700 if k == 0 else 600}" fill="{INK}">{esc(l)}</text>')
    y = HY + HH + 14; kx = x + KX; kw = CW - KX
    spine_x = x + IND
    last_mid = y
    for kid in kids:
        kl = mwrap(kid, FS_C, "Regular", kw - 6); kh = len(kl)*LH_C + 14
        b += f'<rect x="{kx}" y="{y}" width="{kw}" height="{kh}" rx="3" fill="{CHILD}" stroke="#C9CDD2" stroke-width="1"/>'
        b += tx(kx + kw/2, y + kh/2, "\n".join(kl), FS_C, 500, INK, lh=LH_C)
        b += f'<path d="M{spine_x},{y+kh/2} H{kx}" {LINE}/>'
        last_mid = y + kh/2; y += kh + 10
    b += f'<path d="M{spine_x},{HY+HH} V{last_mid}" {LINE}/>'
    bottom = max(bottom, y)
save("wbs5", W, bottom + 2, b)

# ------------------------------------------------------------------ Gantt chart (plan from the approved proposal)
MONTHS = ["Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May"]
CAT = {"Research": "#2F6FB3", "Design": "#8E5BB5", "Development": "#3C9A4B", "Testing": "#EE912C", "Documentation": "#D24B47"}
# (label, first month index, last month index inclusive, category, milestone at end)
TASKS = [("Literature review", 0, 1, "Research", False),
         ("Problem definition and system design", 1, 2, "Design", False),
         ("Booking and Follow-Up Agents", 2, 4, "Development", False),
         ("RAG pipeline and Knowledge Agent", 3, 5, "Development", False),
         ("Sentiment and Complaint Agent", 4, 6, "Development", False),
         ("Voice layer (Twilio, STT, TTS)", 5, 7, "Development", False),
         ("Orchestrator and LangGraph state", 6, 8, "Development", False),
         ("Operator dashboard", 6, 8, "Development", False),
         ("Domain deployment and baseline", 7, 9, "Development", False),
         ("Comparative evaluation", 8, 10, "Testing", False),
         ("Performance and latency testing", 9, 11, "Testing", False),
         ("FYP-I mid report", 9, 9, "Documentation", True),
         ("Documentation and final report", 11, 13, "Documentation", True),
         ("Presentation, viva, deployment guide", 13, 14, "Documentation", True)]
PHASES = [(0, 5, "Proposal and early development", "#EEF2F7"), (6, 10, "FYP-I", "#DCEAF7"), (11, 14, "FYP-II", "#E3F1DF")]
LW = 352; MW = 38; RH = 31
W = LW + MW*len(MONTHS) + 10
Y_PH, Y_YR, Y_MO = 4, 34, 62
TOP = 90
H_ROWS = RH*len(TASKS)
G_BOT = TOP + H_ROWS
GRID = "#D4D4D8"
g = ""
# header frame
g += f'<rect x="4" y="{Y_PH}" width="{LW-4}" height="{TOP-Y_PH}" fill="#F4F4F5" stroke="{GRID}"/>'
g += tx(4 + (LW-4)/2, (Y_PH+TOP)/2, "Task", 18, 700, INK)
for a, z, lab, col in PHASES:
    x = LW + a*MW; w = (z-a+1)*MW
    g += f'<rect x="{x}" y="{Y_PH}" width="{w}" height="{Y_YR-Y_PH}" fill="{col}" stroke="{GRID}"/>'
    g += tx(x + w/2, (Y_PH+Y_YR)/2, lab, 13.5, 700, "#1F2937")
for a, z, lab in [(0, 9, "2026"), (10, 14, "2027")]:
    x = LW + a*MW; w = (z-a+1)*MW
    g += f'<rect x="{x}" y="{Y_YR}" width="{w}" height="{Y_MO-Y_YR}" fill="#FAFAFA" stroke="{GRID}"/>'
    g += tx(x + w/2, (Y_YR+Y_MO)/2, lab, 15, 700, INK)
for i, m in enumerate(MONTHS):
    x = LW + i*MW
    g += f'<rect x="{x}" y="{Y_MO}" width="{MW}" height="{TOP-Y_MO}" fill="#FFFFFF" stroke="{GRID}"/>'
    g += tx(x + MW/2, (Y_MO+TOP)/2 - 2, m, 14.5, 600, MUTED)
    for k in range(1, 4):                       # week ticks
        g += f'<line x1="{x+k*MW/4}" y1="{TOP-5}" x2="{x+k*MW/4}" y2="{TOP}" stroke="{GRID}"/>'
# body rows
for r, (lab, a, z, cat, ms) in enumerate(TASKS):
    y = TOP + r*RH
    if r % 2 == 1:
        g += f'<rect x="4" y="{y}" width="{W-8}" height="{RH}" fill="#F8FAFC"/>'
    g += tx(14, y + RH/2, f"{r+1}. {lab}", 16, 500, INK, anchor="start")
for i in range(len(MONTHS)):
    x = LW + i*MW
    for k in range(1, 4):
        g += f'<line x1="{x+k*MW/4}" y1="{TOP}" x2="{x+k*MW/4}" y2="{G_BOT}" stroke="#EFEFF2" stroke-width="0.8"/>'
    g += f'<line x1="{x}" y1="{TOP}" x2="{x}" y2="{G_BOT}" stroke="{GRID}" stroke-width="1"/>'
g += f'<rect x="4" y="{TOP}" width="{W-8}" height="{H_ROWS}" fill="none" stroke="{GRID}"/>'
g += f'<line x1="{LW}" y1="{Y_PH}" x2="{LW}" y2="{G_BOT}" stroke="#71717A" stroke-width="1.4"/>'
bx = LW + 11*MW                                  # FYP-I / FYP-II boundary
g += f'<line x1="{bx}" y1="{Y_PH}" x2="{bx}" y2="{G_BOT}" stroke="#3F3F46" stroke-width="1.8"/>'
for r, (lab, a, z, cat, ms) in enumerate(TASKS):
    y = TOP + r*RH
    x1 = LW + a*MW + 2; x2 = LW + (z+1)*MW - 2
    g += f'<rect x="{x1}" y="{y+7}" width="{x2-x1}" height="{RH-14}" rx="3" fill="{CAT[cat]}"/>'
    if ms:
        mx = min(x2 + 9, W - 12); my = y + RH/2
        g += f'<polygon points="{mx},{my-7} {mx+7},{my} {mx},{my+7} {mx-7},{my}" fill="#1F2937"/>'
# legend
ly = G_BOT + 18; lx = 14
items = list(CAT.items()) + [("Milestone", None)]
for name, col in items:
    if col:
        g += f'<rect x="{lx}" y="{ly-7}" width="22" height="14" rx="2" fill="{col}"/>'
    else:
        g += f'<polygon points="{lx+11},{ly-8} {lx+19},{ly} {lx+11},{ly+8} {lx+3},{ly}" fill="#1F2937"/>'
    g += tx(lx + 30, ly, name, 15, 500, INK, anchor="start")
    lx += 30 + len(name)*8.6 + 30
save("gantt5", W, ly + 16, g)
print("wbs5/gantt5 ok", W)
