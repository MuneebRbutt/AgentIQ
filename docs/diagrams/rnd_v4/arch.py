"""Layered software architecture, WBS and Gantt chart (no titles inside the canvases)."""
import textwrap

FONT = "Inter"; INK = "#1E293B"; MUTED = "#475569"


def esc(s): return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def tx(x, y, s, size=12, weight=500, color=INK, anchor="middle", width=None, lh=None):
    lines = textwrap.wrap(s, width) if width else s.split("\n")
    lh = lh or size * 1.25
    y0 = y - (len(lines) - 1) * lh / 2
    return "".join(f'<text x="{x:.1f}" y="{y0+i*lh:.1f}" text-anchor="{anchor}" dominant-baseline="central" '
                   f'font-family="{FONT}" font-size="{size}" font-weight="{weight}" fill="{color}">{esc(l)}</text>'
                   for i, l in enumerate(lines))


def box(x, y, w, h, label, fill, stroke, size=12, weight=500, r=8, width=None, color=INK, sub=None):
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}" stroke-width="1.4"/>'
    if sub:
        s += tx(x + w/2, y + h/2 - 8, label, size, weight, color, width=width)
        s += tx(x + w/2, y + h/2 + 11, sub, size - 2, 400, MUTED, width=width)
    else:
        s += tx(x + w/2, y + h/2, label, size, weight, color, width=width)
    return s


def arrow(x1, y1, x2, y2, color="#64748B", dash=False):
    d = ' stroke-dasharray="5 4"' if dash else ''
    return (f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2-7}" stroke="{color}" stroke-width="1.5"{d}/>'
            f'<polygon points="{x2-5},{y2-8} {x2+5},{y2-8} {x2},{y2}" fill="{color}"/>')


def save(name, w, h, body):
    open(f"svg/{name}.svg", "w").write(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
        f'<rect width="100%" height="100%" fill="#FFFFFF"/>{body}</svg>')


# ------------------------------------------------------------------- layered architecture
LAYERS = [
    ("Users", "#F1F5F9", "#94A3B8", "#94A3B8",
     [("Caller", "phone"), ("SMS sender", "mobile"), ("Email sender", "mailbox"), ("Operator", "web browser")]),
    ("Channels", "#ECFDF5", "#34D399", "#10B981",
     [("Twilio Voice", "webhooks, TwiML"), ("Twilio SMS", "webhooks"), ("IMAP / SMTP", "mailbox poller"),
      ("Dashboard", "React SPA")]),
    ("API", "#EFF6FF", "#60A5FA", "#3B82F6",
     [("Channel handlers", "voice, SMS, email"), ("REST API v1", "FastAPI"), ("Auth & tenancy", "JWT sessions")]),
    ("Orchestration", "#F5F3FF", "#A78BFA", "#8B5CF6",
     [("LangGraph Orchestrator", "understand ∥ sentiment → decide → dispatch → reply")]),
    ("Agents", "#FFF7ED", "#FB923C", "#F97316",
     [("Booking", "availability rules"), ("Knowledge", "RAG, MiniLM"),
      ("Sentiment", "DistilBERT, rules"), ("Follow-Up", "background worker")]),
    ("Data", "#F8FAFC", "#94A3B8", "#64748B",
     [("PostgreSQL", "18 tables, job queue"), ("ChromaDB", "vectors per tenant"), ("Redis", "audio cache")]),
    ("External", "#FDF2F8", "#F472B6", "#EC4899",
     [("LLM API", "OpenAI-compatible"), ("Speech services", "Whisper STT, TTS")]),
]
W, LX, LW, BH, GAP = 900, 10, 150, 96, 22
body = ""; y = 10
x0 = LX + LW + 8; x1 = W - 22
for name, fill, stroke, bstroke, items in LAYERS:
    body += f'<rect x="{LX}" y="{y}" width="{W-2*LX}" height="{BH}" rx="12" fill="{fill}" stroke="{stroke}" stroke-width="1.3"/>'
    body += tx(LX + LW/2, y + BH/2, name, 18, 700, "#334155")
    n = len(items); gap = 14
    bw = (x1 - x0 - gap*(n-1)) / n
    for i, (lab, sub) in enumerate(items):
        bx = x0 + i*(bw+gap)
        body += f'<rect x="{bx:.1f}" y="{y+14}" width="{bw:.1f}" height="{BH-28}" rx="9" fill="#FFFFFF" stroke="{bstroke}" stroke-width="1.6"/>'
        body += tx(bx + bw/2, y + BH/2 - 11, lab, 19, 650)
        body += tx(bx + bw/2, y + BH/2 + 15, sub, 15, 400, MUTED)
    if name not in ("Data", "External"):
        for xx in (x0 + (x1-x0)*0.2, x0 + (x1-x0)*0.5, x0 + (x1-x0)*0.8):
            body += arrow(xx, y + BH + 1, xx, y + BH + GAP - 1)
    y += BH + GAP
save("arch", W, y - GAP + 10, body)

# ------------------------------------------------------------------- WBS (two rows of three phases)
PH = [
    ("1. Requirements & Analysis", ["1.1 Literature and competitor review", "1.2 Requirements elicitation",
                                    "1.3 FR, NFR and traceability", "1.4 Use case descriptions"]),
    ("2. System Design", ["2.1 Use case and activity diagrams", "2.2 Architecture design",
                          "2.3 Database design", "2.4 Business-profile schema"]),
    ("3. Core Agents (text first)", ["3.1 Auth and multi-tenancy", "3.2 Booking Agent", "3.3 Knowledge Agent (RAG)",
                                     "3.4 Sentiment and Follow-Up Agents"]),
    ("4. Orchestration & Dashboard", ["4.1 LangGraph orchestrator", "4.2 Conversation API and test console",
                                      "4.3 Operator dashboard"]),
    ("5. Voice & Channels", ["5.1 Twilio voice webhooks", "5.2 Speech-to-text and text-to-speech",
                             "5.3 SMS and email channels"]),
    ("6. Evaluation & Documentation", ["6.1 Unit and integration tests", "6.2 Scenarios and baselines",
                                       "6.3 Usability study kit", "6.4 Deployment guide and reports"]),
]
W = 930; colw = 285; gx = 27; x0 = (W - 3*colw - 2*gx) / 2
IH, IG = 52, 10
body = ""
rowh = 52 + 16 + 4*(IH+IG)
rowy = [8, 8 + rowh + 26]
for r in range(2):
    for c in range(3):
        title, items = PH[r*3 + c]
        x = x0 + c*(colw + gx); y = rowy[r]; cx = x + colw/2
        body += box(x, y, colw, 52, title, "#DBEAFE", "#3B82F6", 17, 700, width=26)
        for i, it in enumerate(items):
            iy = y + 52 + 16 + i*(IH+IG)
            body += f'<path d="M{x+12},{y+52} V{iy+IH/2} H{x+26}" fill="none" stroke="#94A3B8" stroke-width="1.4"/>'
            body += box(x + 26, iy, colw - 26, IH, it, "#FFFFFF", "#93C5FD", 16, 500, r=7, width=27)
save("wbs", W, rowy[1] + rowh + 6, body)

# ------------------------------------------------------------------- Gantt chart (planned schedule)
MONTHS = ["Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May"]
ROWS = [("Literature review", 0, 1, "#3B82F6"), ("Problem formulation and design", 1, 2, "#3B82F6"),
        ("Booking and Follow-Up Agents", 2, 4, "#8B5CF6"), ("Knowledge Agent (RAG)", 3, 5, "#8B5CF6"),
        ("Sentiment & Complaint Agent", 4, 6, "#8B5CF6"), ("Voice layer (Twilio, STT, TTS)", 5, 7, "#F97316"),
        ("Orchestrator and state management", 6, 8, "#F97316"), ("Operator dashboard", 6, 8, "#F97316"),
        ("Three-domain setup and baseline", 7, 9, "#10B981"), ("Comparative evaluation", 8, 10, "#10B981"),
        ("Performance benchmarking", 9, 11, "#10B981"), ("Documentation and final report", 11, 13, "#64748B"),
        ("Presentation and viva", 13, 14, "#64748B")]
LW = 330; MW = 38; RH = 34; TOP = 66; W = LW + MW*len(MONTHS) + 16
body = ""
body += f'<rect x="{LW}" y="8" width="{MW*10}" height="26" rx="4" fill="#E0E7FF"/>' + tx(LW + MW*5, 21, "2026", 16, 700, "#3730A3")
body += f'<rect x="{LW+MW*10}" y="8" width="{MW*5}" height="26" rx="4" fill="#FCE7F3"/>' + tx(LW + MW*12.5, 21, "2027", 16, 700, "#9D174D")
for i, m in enumerate(MONTHS):
    x = LW + i*MW
    body += tx(x + MW/2, 50, m, 14.5, 600, MUTED)
    body += f'<line x1="{x}" y1="38" x2="{x}" y2="{TOP+RH*len(ROWS)}" stroke="#E2E8F0" stroke-width="1"/>'
body += f'<line x1="{LW+MW*len(MONTHS)}" y1="38" x2="{LW+MW*len(MONTHS)}" y2="{TOP+RH*len(ROWS)}" stroke="#E2E8F0"/>'
for r, (lab, a, b, col) in enumerate(ROWS):
    y = TOP + r*RH
    if r % 2 == 0:
        body += f'<rect x="10" y="{y}" width="{W-20}" height="{RH}" fill="#F8FAFC"/>'
    body += tx(16, y + RH/2, lab, 17, 500, INK, anchor="start")
    body += f'<rect x="{LW + a*MW + 3}" y="{y+7}" width="{(b-a)*MW - 6}" height="{RH-14}" rx="8" fill="{col}"/>'
body += f'<line x1="10" y1="{TOP}" x2="{W-10}" y2="{TOP}" stroke="#CBD5E1"/>'
save("gantt", W, TOP + RH*len(ROWS) + 12, body)
print("ok")
