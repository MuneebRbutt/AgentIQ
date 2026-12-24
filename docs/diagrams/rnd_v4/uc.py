"""Use case diagrams for the AgentIQ FYP-I report (UML 2.x, no title inside the canvas)."""
import math, textwrap, os

FONT = "Inter"
INK = "#1E293B"; LINE = "#64748B"; BLUE = "#2563EB"
UC_FILL = "#EEF4FF"; UC_STROKE = "#3B6FD8"; UC2_FILL = "#F5F3FF"; UC2_STROKE = "#7C5CD6"
BOUND = "#94A3B8"
EW, EH = 232, 74          # ellipse size
COL1, COL2 = 330, 650     # ellipse centre x of the two columns
W = 860


def esc(s): return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def text_lines(x, y, label, size=13, weight=500, color=INK, width=20, lh=None):
    lines = textwrap.wrap(label, width) or [""]
    lh = lh or size * 1.22
    y0 = y - (len(lines) - 1) * lh / 2
    return "".join(
        f'<text x="{x:.1f}" y="{y0 + i*lh:.1f}" text-anchor="middle" dominant-baseline="central" '
        f'font-family="{FONT}" font-size="{size}" font-weight="{weight}" fill="{color}">{esc(l)}</text>'
        for i, l in enumerate(lines))


def actor(x, y, name):
    h = 0
    s = (f'<g stroke="{INK}" stroke-width="1.8" fill="none" stroke-linecap="round">'
         f'<circle cx="{x}" cy="{y-34}" r="11" fill="#FFFFFF"/>'
         f'<line x1="{x}" y1="{y-23}" x2="{x}" y2="{y+6}"/>'
         f'<line x1="{x-18}" y1="{y-12}" x2="{x+18}" y2="{y-12}"/>'
         f'<line x1="{x}" y1="{y+6}" x2="{x-14}" y2="{y+30}"/>'
         f'<line x1="{x}" y1="{y+6}" x2="{x+14}" y2="{y+30}"/></g>')
    s += text_lines(x, y + 50, name, size=17, weight=600, width=13)
    return s


def ell_edge(cx, cy, tx, ty, w=EW, h=EH):
    """Point on the ellipse boundary in the direction of (tx, ty)."""
    dx, dy = tx - cx, ty - cy
    if dx == 0 and dy == 0: return cx, cy
    a, b = w / 2, h / 2
    t = 1 / math.sqrt((dx / a) ** 2 + (dy / b) ** 2)
    return cx + dx * t, cy + dy * t


def arrow(x1, y1, x2, y2, label):
    ang = math.atan2(y2 - y1, x2 - x1)
    hx1 = x2 - 11 * math.cos(ang - 0.4); hy1 = y2 - 11 * math.sin(ang - 0.4)
    hx2 = x2 - 11 * math.cos(ang + 0.4); hy2 = y2 - 11 * math.sin(ang + 0.4)
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    s = (f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{LINE}" '
         f'stroke-width="1.3" stroke-dasharray="6 4"/>'
         f'<polyline points="{hx1:.1f},{hy1:.1f} {x2:.1f},{y2:.1f} {hx2:.1f},{hy2:.1f}" fill="none" '
         f'stroke="{LINE}" stroke-width="1.3"/>')
    tw = 80
    s += (f'<rect x="{mx-tw/2:.1f}" y="{my-11:.1f}" width="{tw}" height="22" rx="3" fill="#FFFFFF"/>'
          f'<text x="{mx:.1f}" y="{my:.1f}" text-anchor="middle" dominant-baseline="central" '
          f'font-family="{FONT}" font-size="15" font-style="italic" fill="#475569">{esc(label)}</text>')
    return s


def diagram(name, left, base, right=(), second=(), rels=(), gap=104, uniform=False):
    """left/right: [(actor, [uc ids])]; base/second: [(id, label)]; rels: [(src, dst, 'include'|'extend')]."""
    pos = {}
    top = 70
    for i, (uid, _) in enumerate(base):
        pos[uid] = (COL1, top + i * gap)
    # column 2: place near the mean y of related base use cases, then push apart
    want = []
    for uid, _ in second:
        ys = [pos[a][1] for a, b, _ in rels if b == uid and a in pos] + \
             [pos[b][1] for a, b, _ in rels if a == uid and b in pos]
        want.append([uid, sum(ys) / len(ys) if ys else top])
    want.sort(key=lambda w: w[1])
    for i in range(len(want)):
        if i and want[i][1] < want[i - 1][1] + EH + 40:
            want[i][1] = want[i - 1][1] + EH + 40
    for uid, y in want:
        pos[uid] = (COL2, y)
    if want and len(base) == 1:   # centre a single base use case against its column-2 partners
        pos[base[0][0]] = (COL1, (want[0][1] + want[-1][1]) / 2)
    ys = [p[1] for p in pos.values()]
    y_min, y_max = min(ys) - EH / 2 - 28, max(ys) + EH / 2 + 28
    H = y_max + 40
    bx0 = COL1 - EW / 2 - 34
    bx1 = (COL2 if second else COL1) + EW / 2 + 34
    labels = dict(base) | dict(second)
    parts = []
    # system boundary (no title by request)
    parts.append(f'<rect x="{bx0}" y="{y_min}" width="{bx1-bx0}" height="{y_max-y_min}" rx="10" '
                 f'fill="#FBFDFF" stroke="{BOUND}" stroke-width="1.4"/>')
    actors = []
    def place(lst, x):
        n = len(lst)
        for k, (aname, ucs) in enumerate(lst):
            ay = sum(pos[u][1] for u in ucs) / len(ucs)
            actors.append([aname, x, ay, ucs])
    place(left, 80)
    rx = bx1 + 90
    place(right, rx)
    # de-overlap actors on the same side
    for side_x in {a[1] for a in actors}:
        same = sorted([a for a in actors if a[1] == side_x], key=lambda a: a[2])
        for i in range(1, len(same)):
            if same[i][2] < same[i - 1][2] + 140:
                same[i][2] = same[i - 1][2] + 120
    for aname, ax, ay, ucs in actors:
        for u in ucs:
            ux, uy = pos[u]
            ex, ey = ell_edge(ux, uy, ax, ay - 8)
            sx = ax + (17 if ax < ux else -17)
            parts.append(f'<line x1="{sx}" y1="{ay-8:.1f}" x2="{ex:.1f}" y2="{ey:.1f}" stroke="{INK}" stroke-width="1.3"/>')
    for a, b, kind in rels:
        (x1, y1), (x2, y2) = pos[a], pos[b]
        p1 = ell_edge(x1, y1, x2, y2); p2 = ell_edge(x2, y2, x1, y1)
        parts.append(arrow(*p1, *p2, f"«{kind}»"))
    for uid, (x, y) in pos.items():
        sec = any(uid == s for s, _ in second) and not uniform
        parts.append(f'<ellipse cx="{x}" cy="{y}" rx="{EW/2}" ry="{EH/2}" fill="{UC2_FILL if sec else UC_FILL}" '
                     f'stroke="{UC2_STROKE if sec else UC_STROKE}" stroke-width="1.5"/>')
        parts.append(text_lines(x, y, labels[uid], size=17.5, width=20))
    for aname, ax, ay, _ in actors:
        parts.append(actor(ax, ay, aname))
    width = (rx + 80) if right else (bx1 + 30)
    H = max(H, max(a[2] for a in actors) + 80)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{H:.0f}" viewBox="0 0 {width} {H:.0f}">'
           f'<rect width="100%" height="100%" fill="#FFFFFF"/>' + "".join(parts) + "</svg>")
    os.makedirs("svg", exist_ok=True)
    open(f"svg/{name}.svg", "w").write(svg)


# ---------------------------------------------------------------- the eleven diagrams
diagram("uc00",
        left=[("Customer", ["call", "book", "ask", "complain", "follow"])],
        base=[("call", "Call, Text or Email the Business"), ("book", "Make, Change or Cancel a Booking"),
              ("ask", "Ask a Business Question"), ("complain", "Raise a Complaint"),
              ("follow", "Receive Confirmations and Reminders")],
        second=[("login", "Log In to the Dashboard"), ("profile", "Manage Business Profiles"),
                ("docs", "Manage Knowledge Documents"), ("monitor", "Monitor Conversations and Escalations"),
                ("eval", "Evaluate Against Baselines")],
        right=[("Operator", ["login", "profile", "docs", "monitor"]), ("Evaluator", ["eval"])], gap=104, uniform=True)

diagram("uc01",
        left=[("Operator", ["login", "logout"]), ("Administrator", ["create"])],
        base=[("login", "Log In"), ("logout", "Log Out"), ("create", "Create Operator Account")],
        second=[("validate", "Validate Credentials"), ("lock", "Lock Account After Repeated Failures")],
        rels=[("login", "validate", "include"), ("lock", "login", "extend")])

diagram("uc02",
        left=[("Customer", ["call", "sms", "email"])],
        base=[("call", "Call the Business"), ("sms", "Send an SMS"), ("email", "Send an Email")],
        second=[("speech", "Convert Speech and Text"), ("route", "Identify the Business Profile")],
        right=[("Twilio", ["speech"])],
        rels=[("call", "speech", "include"), ("call", "route", "include"), ("sms", "route", "include"),
              ("email", "route", "include")])

diagram("uc03",
        left=[("Customer", ["handle"])],
        base=[("handle", "Handle Customer Message")],
        second=[("decompose", "Decompose into Subtasks"), ("sentiment", "Assess Sentiment"),
                ("dispatch", "Dispatch Subtasks to Agents"), ("clarify", "Ask a Clarifying Question"),
                ("handoff", "Hand Off to a Person")],
        right=[("LLM Provider", ["decompose"])],
        rels=[("handle", "decompose", "include"), ("handle", "sentiment", "include"),
              ("handle", "dispatch", "include"), ("clarify", "handle", "extend"), ("handoff", "handle", "extend")])

diagram("uc04",
        left=[("Customer", ["make", "change", "cancel"]), ("Operator", ["manage"])],
        base=[("make", "Make a Booking"), ("change", "Change a Booking"), ("cancel", "Cancel a Booking"),
              ("manage", "View and Manage Bookings")],
        second=[("check", "Check Availability"), ("alts", "Suggest Nearest Alternatives"),
                ("policy", "Apply Cancellation Policy")],
        rels=[("make", "check", "include"), ("change", "check", "include"), ("alts", "check", "extend"),
              ("cancel", "policy", "include")])

diagram("uc05",
        left=[("Operator", ["upload", "delete"]), ("Customer", ["ask"])],
        base=[("upload", "Upload Knowledge Document"), ("delete", "Delete Document"), ("ask", "Ask a Business Question")],
        second=[("index", "Chunk and Embed Document"), ("retrieve", "Retrieve Relevant Passages"),
                ("na", "Reply 'Information Not Available'")],
        rels=[("upload", "index", "include"), ("ask", "retrieve", "include"), ("na", "ask", "extend")])

diagram("uc06",
        left=[("Customer", ["message"]), ("Operator", ["resolve"])],
        base=[("message", "Send a Message"), ("resolve", "Acknowledge and Resolve Escalation")],
        second=[("classify", "Classify Sentiment"), ("escalate", "Escalate to a Person"),
                ("notify", "Notify Operator")],
        rels=[("message", "classify", "include"), ("escalate", "message", "extend"),
              ("escalate", "notify", "include")])

diagram("uc07",
        left=[("Customer", ["confirm", "remind", "feedback"]), ("Operator", ["manage"])],
        base=[("confirm", "Receive Booking Confirmation"), ("remind", "Receive Booking Reminder"),
              ("feedback", "Receive Feedback Request"), ("manage", "View and Cancel Follow-Ups")],
        second=[("deliver", "Deliver by SMS or Email")],
        right=[("Twilio / Mail Server", ["deliver"])],
        rels=[("confirm", "deliver", "include"), ("remind", "deliver", "include"), ("feedback", "deliver", "include")])

diagram("uc08",
        left=[("Operator", ["create", "edit", "connect", "test", "monitor"])],
        base=[("create", "Create Profile from Template"), ("edit", "Edit Profile Settings"),
              ("connect", "Connect Numbers and Email Addresses"), ("test", "Test in Text Console"),
              ("monitor", "View Conversations and Analytics")],
        second=[("validate", "Validate Profile Fields")],
        rels=[("create", "validate", "include"), ("edit", "validate", "include")])

diagram("uc09",
        left=[("Operator", ["api"]), ("Customer", ["converse"])],
        base=[("api", "Access Data Through REST API"), ("converse", "Hold a Multi-Turn Conversation")],
        second=[("scope", "Enforce Tenant Isolation"), ("store", "Store Records in PostgreSQL"),
                ("state", "Persist Conversation State")],
        rels=[("api", "scope", "include"), ("api", "store", "include"), ("converse", "state", "include")])

diagram("uc10",
        left=[("Evaluator", ["run", "compare", "deploy"]), ("Participant", ["study"])],
        base=[("run", "Run Evaluation Scenarios"), ("compare", "Compare with Baselines"),
              ("study", "Take Part in Usability Study"), ("deploy", "Deploy for a New Business")],
        second=[("score", "Score Completion, Accuracy and Time"), ("sus", "Complete SUS Questionnaire")],
        rels=[("run", "score", "include"), ("study", "sus", "include")])
print("ok")
