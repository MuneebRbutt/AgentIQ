"""Draw UML use case diagrams in the style of the existing AgentIQ UC SVGs."""
import html, math
B, F, FONT = '#1565C0', '#E3F2FD', 'DejaVu Sans, Verdana, Arial, sans-serif'
RX, RY = 112, 36
def esc(s): return html.escape(s)
class UC:
    def __init__(s, w, h, title):
        s.w, s.h, s.el, s.top = w, h, [], []
        s.title = title; s.uc = {}; s.act = {}
    def text(s, x, y, t, size=15, bold=False, italic=False, lh=None):
        lines = t.split('\n'); lh = lh or size * 1.22; y0 = y - (len(lines) - 1) * lh / 2
        sp = ''.join(f'<tspan x="{x}" y="{y0 + i*lh:.1f}">{esc(l)}</tspan>' for i, l in enumerate(lines))
        s.top.append(f'<text font-size="{size}" font-weight="{"bold" if bold else "normal"}" font-style="{"italic" if italic else "normal"}" text-anchor="middle" dominant-baseline="central" fill="#000000">{sp}</text>')
    def boundary(s, x, y, w, h, label='AgentIQ'):
        s.el.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" fill="#FFFFFF" stroke="#000000" stroke-width="2"/>')
        s.text(x + w/2, y + 22, label, 17, bold=True)
    def usecase(s, key, cx, cy, label):
        s.uc[key] = (cx, cy)
        s.top.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{RX}" ry="{RY}" fill="{F}" stroke="{B}" stroke-width="1.6"/>')
        s.text(cx, cy, label, 15)
    def human(s, key, x, y, label):
        s.act[key] = ('h', x, y)
        s.top.append(f'<g fill="none" stroke="{B}" stroke-width="2.2"><circle cx="{x}" cy="{y-28}" r="12" fill="{F}"/>'
                     f'<line x1="{x}" y1="{y-16}" x2="{x}" y2="{y+14}"/><line x1="{x-22}" y1="{y-4}" x2="{x+22}" y2="{y-4}"/>'
                     f'<line x1="{x}" y1="{y+14}" x2="{x-18}" y2="{y+38}"/><line x1="{x}" y1="{y+14}" x2="{x+18}" y2="{y+38}"/></g>')
        s.text(x, y + 56, label, 15, bold=True)
    def system(s, key, x, y, label, w=210, h=66):
        s.act[key] = ('s', x, y, w, h)
        s.top.append(f'<rect x="{x-w/2}" y="{y-h/2}" width="{w}" height="{h}" rx="5" fill="{F}" stroke="{B}" stroke-width="1.6"/>')
        s.text(x, y - h/2 + 13, '«system»', 12, italic=True)
        s.text(x, y + 9, label, 15, bold=True)
    def _edge_point(s, key, tx, ty):
        if key in s.uc:
            cx, cy = s.uc[key]; a = math.atan2(ty - cy, tx - cx)
            t = 1 / math.sqrt((math.cos(a)/RX)**2 + (math.sin(a)/RY)**2)
            return cx + t*math.cos(a), cy + t*math.sin(a)
        a = s.act[key]
        if a[0] == 'h':
            x, y = a[1], a[2]; return (x + (30 if tx > x else -30), y)
        _, x, y, w, h = a
        return (x + w/2 if tx > x else x - w/2, y)
    def assoc(s, actor, uc):
        ux, uy = s.uc[uc]; ax, ay = s._edge_point(actor, ux, uy); bx, by = s._edge_point(uc, ax, ay)
        s.el.append(f'<line x1="{ax:.1f}" y1="{ay:.1f}" x2="{bx:.1f}" y2="{by:.1f}" stroke="{B}" stroke-width="1.6"/>')
    def rel(s, frm, to, kind):
        fx, fy = s.uc[frm]; tx, ty = s.uc[to]
        x1, y1 = s._edge_point(frm, tx, ty); x2, y2 = s._edge_point(to, fx, fy)
        s.el.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{B}" stroke-width="1.4" stroke-dasharray="6 4" marker-end="url(#open)"/>')
        mx, my = (x1 + x2)/2, (y1 + y2)/2; lab = f'«{kind}»'; wdt = len(lab)*6.8 + 6
        s.el.append(f'<rect x="{mx-wdt/2:.1f}" y="{my-9:.1f}" width="{wdt:.1f}" height="18" fill="#FFFFFF"/>')
        s.el.append(f'<text x="{mx:.1f}" y="{my:.1f}" font-size="12" font-style="italic" text-anchor="middle" dominant-baseline="central">{esc(lab)}</text>')
    def save(s, path):
        head = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{s.w}" height="{s.h}" viewBox="0 0 {s.w} {s.h}" font-family="{FONT}">'
                f'<defs><marker id="open" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="11" markerHeight="11" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M1,1 L11,6 L1,11" fill="none" stroke="{B}" stroke-width="1.5"/></marker></defs>'
                f'<rect width="{s.w}" height="{s.h}" fill="#FFFFFF"/>'
                f'<text x="{s.w/2}" y="40" font-size="22" font-weight="bold" text-anchor="middle" dominant-baseline="central">{esc(s.title)}</text>')
        open(path, 'w').write(head + ''.join(s.el) + ''.join(s.top) + '</svg>')

# ---------------- UC-03 ----------------
d = UC(1300, 900, 'UC-03: AI Orchestrator (Supervisor Agent)')
d.boundary(300, 80, 690, 790)
d.usecase('handle', 470, 400, 'Handle Customer\nMessage')
d.usecase('state', 820, 150, 'Load and Save\nConversation State')
d.usecase('intents', 820, 250, 'Identify Intents\n(LLM)')
d.usecase('merge', 820, 350, 'Merge Results into\nOne Reply (LLM)')
d.usecase('split', 820, 450, 'Split into Typed\nSubtasks')
d.usecase('sent', 820, 550, 'Assess Sentiment of\nEvery Message')
d.usecase('route', 820, 660, 'Route Subtasks to\nBooking / Knowledge')
d.usecase('parallel', 820, 800, 'Run Independent\nSubtasks in Parallel')
d.usecase('clarify', 360, 600, 'Ask a Clarifying\nQuestion')
d.usecase('handoff', 560, 790, 'Hand Off to a\nPerson')
for u in ('state', 'intents', 'split', 'sent', 'route', 'merge'): d.rel('handle', u, 'include')
d.rel('clarify', 'handle', 'extend'); d.rel('handoff', 'handle', 'extend'); d.rel('parallel', 'route', 'extend')
d.human('cust', 140, 390, 'Customer (any\nchannel)'); d.assoc('cust', 'handle')
d.system('llm', 1150, 300, 'LLM Provider'); d.assoc('llm', 'intents'); d.assoc('llm', 'merge')
d.system('senta', 1150, 550, 'Sentiment Agent'); d.assoc('senta', 'sent')
d.system('book', 1150, 640, 'Booking Agent'); d.assoc('book', 'route')
d.system('know', 1150, 730, 'Knowledge Agent'); d.assoc('know', 'route')
d.save('uc-03-orchestrator.svg')

# ---------------- UC-07 ----------------
d = UC(1300, 860, 'UC-07: Follow-Up Agent')
d.boundary(300, 80, 690, 750)
d.usecase('plan', 470, 260, 'Plan Follow-Ups from\nBooking Events and\nEnded Conversations')
d.usecase('eval', 820, 150, 'Evaluate Booking or\nConversation Outcome')
d.usecase('conf', 820, 250, 'Schedule Booking\nConfirmation')
d.usecase('rem', 820, 350, 'Schedule Reminder')
d.usecase('fb', 820, 450, 'Schedule Feedback\nRequest')
d.usecase('cancelrem', 470, 440, 'Cancel Pending\nReminders on Change')
d.usecase('deliver', 470, 590, 'Deliver Due\nFollow-Ups')
d.usecase('send', 820, 590, 'Send by SMS or Email')
d.usecase('retry', 820, 720, 'Retry Once on\nFailure')
d.usecase('view', 470, 750, 'View and Cancel\nFollow-Ups')
d.rel('plan', 'eval', 'include'); d.rel('conf', 'plan', 'extend'); d.rel('rem', 'plan', 'extend'); d.rel('fb', 'plan', 'extend')
d.rel('cancelrem', 'plan', 'extend'); d.rel('deliver', 'send', 'include'); d.rel('retry', 'send', 'extend')
d.system('worker', 140, 400, 'Follow-Up Worker\n(Timer)', h=74); d.assoc('worker', 'plan'); d.assoc('worker', 'deliver')
d.human('cust', 140, 590, 'Customer'); d.assoc('cust', 'deliver')
d.human('op', 140, 740, 'Operator'); d.assoc('op', 'view')
d.system('sms', 1150, 540, 'Twilio SMS'); d.assoc('sms', 'send')
d.system('smtp', 1150, 640, 'Email Server (SMTP)'); d.assoc('smtp', 'send')
d.save('uc-07-follow-up-agent.svg')

# ---------------- UC-09 ----------------
d = UC(1300, 880, 'UC-09: Backend & Data Services')
d.boundary(300, 80, 690, 770)
d.usecase('api', 470, 190, 'Serve REST API\nRequests')
d.usecase('auth', 820, 140, 'Authenticate Request\n(JWT)')
d.usecase('tenant', 820, 240, 'Enforce Tenant\nIsolation')
d.usecase('store', 470, 390, 'Store Operational\nRecords')
d.usecase('link', 820, 340, 'Link Record to\nProfile and\nInteraction')
d.usecase('rollback', 820, 440, 'Roll Back and Log\nFailed Write')
d.usecase('state', 470, 540, 'Persist Conversation\nState')
d.usecase('vec', 470, 670, 'Maintain Vector\nEmbeddings')
d.usecase('audio', 470, 790, 'Cache Synthesised\nAudio')
d.rel('api', 'auth', 'include'); d.rel('api', 'tenant', 'include'); d.rel('store', 'link', 'include'); d.rel('rollback', 'store', 'extend')
d.system('dash', 140, 190, 'Operator Dashboard'); d.assoc('dash', 'api')
d.system('orch', 140, 590, 'Orchestrator, Agents\nand Channels', h=74)
for u in ('store', 'state', 'vec', 'audio'): d.assoc('orch', u)
d.system('pg', 1150, 600, 'PostgreSQL'); d.assoc('pg', 'store'); d.assoc('pg', 'state')
d.system('chroma', 1150, 690, 'Vector Store\n(Chroma)', h=74); d.assoc('chroma', 'vec')
d.system('redis', 1150, 800, 'Redis Cache'); d.assoc('redis', 'audio')
d.save('uc-09-backend-data.svg')
