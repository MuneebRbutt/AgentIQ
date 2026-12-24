from svgkit import *
W,H=1200,930; s=Svg(W,H); bw,bh=210,46
X1,X2,X3=40,495,950
P={'ch':(X1,100),'or':(X2,100),'db':(X3,100),'sa':(X1,320),'g':(X2,320),'llm':(X3,320),
   'ka':(260,560),'ba':(730,560),'ks':(260,730),'bs':(730,730),'vs':(260,870)}
N={'ch':':Text channel','or':':Orchestrator','db':':PostgreSQL','sa':':SentimentAgent','g':':TurnGraph','llm':':LLMClient',
   'ka':':KnowledgeAgent','ba':':BookingAgent','ks':':KnowledgeService','bs':':BookingService','vs':':ChromaVectorStore'}
def c(k,side):
    x,y=P[k]; return {'l':(x,y+bh/2),'r':(x+bw,y+bh/2),'t':(x+bw/2,y),'b':(x+bw/2,y+bh)}[side]
def link(a,sa,b,sb,mid=None): s.line([c(a,sa)]+(mid or [])+[c(b,sb)],arrow=False)
def msg(x,y,t,anchor='start'): s.text(x,y,t,12.5,anchor=anchor,color='#0D47A1')
m12=(X1+bw+X2)/2; m23=(X2+bw+X3)/2; gx=X2+bw/2
link('ch','r','or','l'); msg(m12,108,'1: handle(request) →','middle'); msg(m12,142,'9: TurnOutcome ←','middle')
link('or','r','db','l'); msg(m23,80,'2: load profile, interaction,','middle'); msg(m23,98,'memory, history →','middle'); msg(m23,144,'8: save turns, sentiment,','middle'); msg(m23,162,'memory (one COMMIT) →','middle')
link('or','b','g','t'); msg(gx+10,232,'3: ainvoke(state) ↓')
link('g','l','sa','r'); msg(m12,328,'4a: run(SentimentSubtask) ←','middle'); msg(m12,364,'[in parallel with 4b]','middle')
link('g','r','llm','l'); msg(m23,328,'4b: understand() → t1, t2','middle'); msg(m23,364,'7: compose reply(results) →','middle')
link('g','b','ka','t',[(gx,450),(365,450)]); msg(355,432,'5a: run(t1 knowledge) ↓','end')
link('g','b','ba','t',[(gx,450),(835,450)]); msg(845,432,'5b: run(t2 booking) ↓')
msg(845,520,'← NEEDS_INFO(name, phone)'); msg(gx+10,415,'[5a || 5b]')
link('ka','r','llm','b',[(560,583),(560,500),(1055,500)]); msg(570,488,'5a.3: grounded answer(passages) ↑')
link('ka','b','ks','t'); msg(375,650,'5a.1: search(profile, question) ↓')
link('ks','b','vs','t'); msg(375,808,'5a.2: query(tenant collection, profile_id, k) ↓')
link('ba','b','bs','t'); msg(845,650,'5b.1: check(profile, request) ↓')
link('bs','r','db','r',[(1185,753),(1185,123)]); msg(1175,700,'5b.2: existing bookings ↑','end')
for k,(x,y) in P.items(): s.box(x,y,bw,bh,N[k],underline=True,size=14)
s.text(W/2,58,'"What time do you close on Friday, and book a table for 4 at 8pm?"',14,italic=True)
s.save('collaboration.svg','Collaboration Diagram: One Multi-Intent Turn')
