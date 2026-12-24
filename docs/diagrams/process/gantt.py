"""Gantt chart of the planned schedule from the approved proposal (Table 2 of the proposal)."""
from svgkit import *
months = ["Mar '26","Apr '26","May '26","Jun '26","Jul '26","Aug '26","Sep '26","Oct '26","Nov '26","Dec '26","Jan '27","Feb '27","Mar '27","Apr '27","May '27"]
# (phase, activity, first month index, last month index) - month ranges as planned in the approved proposal
rows = [
 ('Research', 'Literature review: multi-agent AI, LLM support, IVR, voice AI', 0, 1),
 ('Design', 'Problem formulation, objectives and system design', 1, 2),
 ('Agents', 'Booking Agent and Follow-Up Agent', 2, 4),
 ('Agents', 'Knowledge Agent (RAG pipeline, ChromaDB)', 3, 5),
 ('Agents', 'Sentiment & Complaint Agent and escalation', 4, 6),
 ('Voice', 'Voice layer: Twilio, speech-to-text, text-to-speech', 5, 7),
 ('Integration', 'Orchestrator and LangGraph state management', 6, 8),
 ('Integration', 'Operator dashboard (React, Tailwind CSS)', 6, 8),
 ('Deployment', 'Three-domain deployment and single-agent baseline', 7, 9),
 ('Evaluation', 'Comparative evaluation against baselines', 8, 10),
 ('Evaluation', 'Performance and latency benchmarking', 9, 11),
 ('Reporting', 'Documentation and final report', 11, 13),
 ('Reporting', 'Final presentation, viva and deployment guide', 13, 14),
]
COL = {'Research':'#90CAF9','Design':'#64B5F6','Agents':'#42A5F5','Voice':'#1E88E5','Integration':'#1976D2','Deployment':'#1565C0','Evaluation':'#0D47A1','Reporting':'#5C6BC0'}
L, PH, ACT, MW, RH, TOP = 20, 110, 400, 46, 34, 80
W = L + PH + ACT + MW*len(months) + 20
H = TOP + 40 + RH*len(rows) + 60
s = Svg(W, H)
x0 = L + PH + ACT
s.box(L, TOP, PH, 40, 'Phase', fill='#BBDEFB', r=0, size=13, bold=True)
s.box(L+PH, TOP, ACT, 40, 'Activity', fill='#BBDEFB', r=0, size=13, bold=True)
for i, m in enumerate(months):
    s.box(x0 + i*MW, TOP, MW, 40, m.replace(' ', '\n'), fill='#BBDEFB', r=0, size=11)
for r, (ph, act, a, b) in enumerate(rows):
    y = TOP + 40 + r*RH
    shade = '#FFFFFF' if r % 2 == 0 else '#F5F9FE'
    s.box(L, y, PH, RH, ph, fill=shade, r=0, size=12, sw=0.8)
    s.el.append(f'<rect x="{L+PH}" y="{y}" width="{ACT}" height="{RH}" fill="{shade}" stroke="{BLUE}" stroke-width="0.8"/>')
    s.text(L+PH+8, y+RH/2, act, 12, anchor='start')
    for i in range(len(months)):
        s.el.append(f'<rect x="{x0+i*MW}" y="{y}" width="{MW}" height="{RH}" fill="{shade}" stroke="#BBDEFB" stroke-width="0.8"/>')
    s.el.append(f'<rect x="{x0+a*MW+3}" y="{y+7}" width="{(b-a+1)*MW-6}" height="{RH-14}" rx="4" fill="{COL[ph]}"/>')
s.text(L, H-30, 'Planned schedule as approved in the project proposal (activities shared by all three members; dates are planned, not recorded).', 12, anchor='start', italic=True, color='#37474F')
s.save('gantt.svg', 'Gantt Chart: Planned Project Schedule (March 2026 to May 2027)')
