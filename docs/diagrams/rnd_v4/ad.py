"""UML 2.x activity diagrams for the AgentIQ FYP-I report.

Every diagram has exactly one initial node and exactly ONE activity final node; alternative
paths re-join at a merge node before the final node. Guards are written in [brackets] on the
edges leaving a decision node. No title text is placed inside the canvas.
"""
import subprocess, os, re

HEAD = '''digraph G {
  graph [rankdir=TB, bgcolor="white", pad="0.25", nodesep="0.4", ranksep="0.28", splines=true,
         fontname="Inter"];
  node  [fontname="Inter", fontsize=16, fontcolor="#1E293B"];
  edge  [fontname="Inter", fontsize=14, fontcolor="#475569", color="#64748B", arrowsize=0.7,
         penwidth=1.2];
'''

def A(n, label):      # action node
    return (f'  {n} [shape=box, style="rounded,filled", fillcolor="#EEF4FF", color="#3B6FD8", '
            f'penwidth=1.4, margin="0.20,0.09", label="{label}"];\n')

def D(n):             # decision or merge node
    return (f'  {n} [shape=diamond, style=filled, fillcolor="#FFF6DB", color="#D99A1B", penwidth=1.3, '
            f'width=0.42, height=0.42, fixedsize=true, label=""];\n')

def START(n="start"):
    return f'  {n} [shape=circle, style=filled, fillcolor="#1E293B", color="#1E293B", width=0.28, fixedsize=true, label=""];\n'

def END(n="end"):     # activity final: filled dot inside a ring
    return (f'  {n} [shape=doublecircle, style=filled, fillcolor="#1E293B", color="#1E293B", '
            f'width=0.24, fixedsize=true, label="", penwidth=1.5];\n')

def BAR(n):           # fork / join bar
    return f'  {n} [shape=box, style=filled, fillcolor="#1E293B", color="#1E293B", width=2.2, height=0.06, fixedsize=true, label=""];\n'

def E(a, b, guard=None, **kw):
    attrs = [f'label="  [{guard}]  "'] if guard else []
    attrs += [f'{k}="{v}"' for k, v in kw.items()]
    return f'  {a} -> {b} [{", ".join(attrs)}];\n' if attrs else f'  {a} -> {b};\n'

def build(name, body):
    dot = HEAD + body + '}\n'
    assert dot.count('shape=doublecircle') == 1, name + ': exactly one final node'
    assert dot.count('shape=circle') == 1, name + ': exactly one initial node'
    os.makedirs('dot', exist_ok=True); os.makedirs('svg', exist_ok=True)
    open(f'dot/{name}.dot', 'w').write(dot)
    subprocess.run(['dot', '-Tsvg', f'dot/{name}.dot', '-o', f'svg/{name}.svg'], check=True)

# AD-01 Operator authentication --------------------------------------------------------------
build('ad01',
  START() + A('enter', 'Enter email and password') + A('verify', 'Check account status\\nand password hash') +
  D('ok') + A('reset', 'Reset failed-attempt count') + A('session', 'Create session and\\nissue access token') +
  A('dash', 'Open the dashboard') + A('fail', 'Record failed attempt') + D('five') +
  A('lock', 'Lock account for 15 minutes') + D('m1') + A('msg', 'Show generic\\n“invalid email or password”') + END() +
  E('start', 'enter') + E('enter', 'verify') + E('verify', 'ok') +
  E('ok', 'reset', 'valid') + E('reset', 'session') + E('session', 'dash') + E('dash', 'end') +
  E('ok', 'fail', 'invalid') + E('fail', 'five') + E('five', 'lock', '5th failure') + E('five', 'm1', 'else') +
  E('lock', 'm1') + E('m1', 'msg') + E('msg', 'enter', constraint='false'))

# AD-02 Voice call ---------------------------------------------------------------------------
build('ad02',
  START() + A('route', 'Identify business from\\nthe dialled number') + D('conn') +
  A('open', 'Open interaction and\\ncall record') + A('listen', 'Speak prompt and\\nlisten to caller') + D('heard') +
  A('stt', 'Convert speech to text') + A('orch', 'Send text to the Orchestrator') +
  A('tts', 'Convert reply to speech\\nand record timings') + D('more') + A('sil', 'Count the silence') + D('many') +
  A('notc', 'Say “number not connected”') + D('m') + A('bye', 'Speak final message\\nand hang up') + END() +
  E('start', 'route') + E('route', 'conn') + E('conn', 'open', 'connected') + E('conn', 'notc', 'not connected') +
  E('open', 'listen') + E('listen', 'heard') + E('heard', 'stt', 'speech') + E('heard', 'sil', 'silence') +
  E('stt', 'orch') + E('orch', 'tts') + E('tts', 'more') + E('more', 'listen', 'conversation open', constraint='false') +
  E('more', 'm', 'handed off') + E('sil', 'many') + E('many', 'listen', '≤ 2 silences', constraint='false') +
  E('many', 'm', '> 2 silences') + E('notc', 'm') + E('m', 'bye') + E('bye', 'end'))

# AD-03 Orchestrator turn --------------------------------------------------------------------
build('ad03',
  START() + A('load', 'Load profile and\\nconversation memory') + BAR('fork') +
  A('und', 'Understand request and\\ndecompose into subtasks') + A('sent', 'Assess sentiment\\nof the message') +
  BAR('join') + D('dec') + A('esc', 'Hand off to a person') + A('clar', 'Ask a clarifying question') +
  A('run', 'Run ready subtasks in parallel\\n(Booking / Knowledge Agent)') + D('left') + D('m') +
  A('reply', 'Compose one reply\\nfrom agent results') + A('save', 'Save turn, memory and\\nsentiment; return reply') + END() +
  E('start', 'load') + E('load', 'fork') + E('fork', 'und') + E('fork', 'sent') + E('und', 'join') + E('sent', 'join') +
  E('join', 'dec') + E('dec', 'esc', 'escalation rule met') + E('dec', 'clar', 'unclear request') +
  E('dec', 'run', 'subtasks ready') + E('run', 'left') + E('left', 'run', 'dependent subtasks left', constraint='false') +
  E('left', 'reply', 'all done') + E('reply', 'm') + E('esc', 'm') + E('clar', 'm') + E('m', 'save') + E('save', 'end'))

# AD-04 Make a booking -----------------------------------------------------------------------
build('ad04',
  START() + A('recv', 'Receive booking subtask') + D('det') + A('ask', 'Ask for missing details') +
  A('check', 'Check availability in\\nthe business profile') + D('av') + A('alt', 'Offer up to three\\nnearest alternatives') +
  D('conf') + A('read', 'Read back details and\\nask the customer to confirm') +
  A('create', 'Re-check under lock\\nand create booking') + A('ref', 'Record booking event and\\nreturn the reference') +
  D('m') + A('ret', 'Return result to\\nthe Orchestrator') + END() +
  E('start', 'recv') + E('recv', 'det') + E('det', 'ask', 'details missing') + E('det', 'check', 'complete') +
  E('check', 'av') + E('av', 'alt', 'unavailable') + E('av', 'conf', 'available') +
  E('conf', 'read', 'not confirmed') + E('conf', 'create', 'customer said yes') + E('create', 'ref') +
  E('ask', 'm') + E('alt', 'm') + E('read', 'm') + E('ref', 'm') + E('m', 'ret') + E('ret', 'end'))

# AD-05 Knowledge ----------------------------------------------------------------------------
build('ad05',
  START() + D('kind') + A('extract', 'Extract text from the file') + A('chunk', 'Split into chunks and\\nembed (MiniLM)') +
  D('same') + A('replace', 'Replace the old document\\nand its chunks') + D('m1') +
  A('store', 'Store vectors in the\\ntenant’s collection') +
  A('retr', 'Retrieve top 4 passages\\n(similarity ≥ 0.30)') + D('found') +
  A('ans', 'Generate answer from\\nthe passages only') + A('na', 'Reply that the information\\nis not available') +
  D('m2') + D('m3') + END() +
  E('start', 'kind') + E('kind', 'extract', 'document uploaded') + E('kind', 'retr', 'question asked') +
  E('extract', 'chunk') + E('chunk', 'same') + E('same', 'replace', 'same file name') + E('same', 'm1', 'new file') +
  E('replace', 'm1') + E('m1', 'store') + E('store', 'm3') +
  E('retr', 'found') + E('found', 'ans', 'passages found') + E('found', 'na', 'none') +
  E('ans', 'm2') + E('na', 'm2') + E('m2', 'm3') + E('m3', 'end'))

# AD-06 Sentiment and escalation -------------------------------------------------------------
build('ad06',
  START() + A('cls', 'Classify message sentiment\\n(DistilBERT)') +
  A('rules', 'Apply escalation rules\\n(threshold, keywords, streak)') + D('esc') +
  A('rec', 'Create escalation record') + A('hand', 'Send hand-off message\\nto the customer') +
  A('notify', 'Notify operator by\\nSMS or email') + D('low') + A('review', 'Mark conversation\\nfor review') +
  D('m') + A('store', 'Store sentiment\\nwith the turn') + END() +
  E('start', 'cls') + E('cls', 'rules') + E('rules', 'esc') + E('esc', 'rec', 'rule matched') +
  E('rec', 'hand') + E('hand', 'notify') + E('esc', 'low', 'no rule matched') +
  E('low', 'review', 'low confidence') + E('low', 'm', 'confident') + E('review', 'm') + E('notify', 'm') +
  E('m', 'store') + E('store', 'end'))

# AD-07 Follow-up worker ---------------------------------------------------------------------
build('ad07',
  START() + A('pick', 'Claim next booking event or\\nended conversation (SKIP LOCKED)') + D('type') +
  A('plan', 'Schedule confirmation and\\n24-hour reminder') + A('cancel', 'Cancel pending\\nfollow-ups') +
  A('fb', 'Schedule feedback request') + D('m1') + A('send', 'Send due messages\\nby SMS or email') + D('ok') +
  A('retry', 'Retry once, then\\nmark as failed') + A('sent', 'Mark as sent') + D('m2') + END() +
  E('start', 'pick') + E('pick', 'type') + E('type', 'plan', 'booking made / changed') +
  E('type', 'cancel', 'booking cancelled') + E('type', 'fb', 'conversation closed,\\nfeedback on') +
  E('type', 'm1', 'nothing to send') + E('plan', 'm1') + E('cancel', 'm1') + E('fb', 'm1') +
  E('m1', 'send') + E('send', 'ok') + E('ok', 'sent', 'delivered') + E('ok', 'retry', 'failed') +
  E('sent', 'm2') + E('retry', 'm2') + E('m2', 'end'))

# AD-08 Business profile in the dashboard ----------------------------------------------------
build('ad08',
  START() + D('new') + A('tpl', 'Create profile from a\\nhotel, restaurant or clinic template') +
  A('open', 'Open existing profile settings') + D('m1') + A('edit', 'Edit services, resources,\\nrules and policies') +
  A('submit', 'Submit the form') + D('valid') + A('errs', 'Show each error\\nunder its field') + D('conflict') +
  A('reload', 'Show conflict and\\nload latest version') + A('save', 'Save new profile version') +
  A('test', 'Try the profile in\\nthe text console') + END() +
  E('start', 'new') + E('new', 'tpl', 'new business') + E('new', 'open', 'existing') + E('tpl', 'm1') + E('open', 'm1') +
  E('m1', 'edit') + E('edit', 'submit') + E('submit', 'valid') + E('valid', 'errs', 'invalid') +
  E('errs', 'edit', constraint='false') + E('valid', 'conflict', 'valid') +
  E('conflict', 'reload', 'edited elsewhere') + E('reload', 'edit', constraint='false') +
  E('conflict', 'save', 'no conflict') + E('save', 'test') + E('test', 'end'))

# AD-09 Backend request ----------------------------------------------------------------------
build('ad09',
  START() + A('recv', 'Receive API request') + A('auth', 'Validate token and session') + D('ok') +
  A('deny', 'Return 401 problem response') + A('scope', 'Scope the query to the\\noperator’s tenant') +
  A('tx', 'Run work in a\\ndatabase transaction') + D('done') + A('rb', 'Roll back and return\\nerror response') +
  A('commit', 'Commit and return\\nJSON response') + D('m') + A('log', 'Write structured log\\nwith request ID') + END() +
  E('start', 'recv') + E('recv', 'auth') + E('auth', 'ok') + E('ok', 'deny', 'invalid') + E('ok', 'scope', 'valid') +
  E('scope', 'tx') + E('tx', 'done') + E('done', 'commit', 'success') + E('done', 'rb', 'error') +
  E('deny', 'm') + E('rb', 'm') + E('commit', 'm') + E('m', 'log') + E('log', 'end'))

# AD-10 Evaluation ---------------------------------------------------------------------------
build('ad10',
  START() + A('load', 'Load 30 scenarios and validate\\nagainst example profiles') +
  A('env', 'Create throwaway tenant and\\nupload knowledge documents') +
  A('run', 'Run all scenarios on the next system\\n(AgentIQ, single-agent, IVR)') + D('more') +
  A('score', 'Score task completion, accuracy\\nand response time') + D('amb') +
  A('adj', 'Adjudicate unclear\\noutcomes manually') + D('m') + A('report', 'Generate comparison report') + END() +
  E('start', 'load') + E('load', 'env') + E('env', 'run') + E('run', 'more') +
  E('more', 'run', 'systems left', constraint='false') + E('more', 'score', 'all systems run') + E('score', 'amb') +
  E('amb', 'adj', 'unclear outcomes') + E('amb', 'm', 'none') + E('adj', 'm') + E('m', 'report') + E('report', 'end'))
print('ok')
