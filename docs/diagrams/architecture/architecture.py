from svgkit import *
W,H=1000,1240; s=Svg(W,H)
L,R=20,770   # main column x-range; providers column to the right
def row(y,h,items,x0=L+15,x1=R-15,size=12,fill=FILL,gap=12):
    n=len(items); w=(x1-x0-gap*(n-1))/n
    for i,t in enumerate(items): s.box(x0+i*(w+gap),y,w,h,t,size=size,fill=fill)
def down(y1,y2,label,x=(L+R)/2):
    s.line([(x,y1),(x,y2)],sw=2.2); s.text(x+10,(y1+y2)/2,label,11,anchor='start',italic=True,color='#37474F')
# Users
s.band(L,50,R-L,95,'Users','#FAFAFA','#90A4AE')
row(78,52,['Customer\n(phone call, SMS, email)','Operator\n(web browser)','Evaluator / developer\n(command line)'],fill='white')
down(145,170,'calls, texts, emails, HTTPS')
# 1 presentation & channels
s.band(L,170,R-L,135,'1. Presentation and Channel Layer','#F1F8E9','#7CB342')
row(198,44,['Voice webhooks\n(Twilio TwiML)','SMS webhook\n(Twilio)','Email poller\n(IMAP in, SMTP out)'],size=12)
row(250,44,['Operator Dashboard\n(React + Vite + Tailwind)','REST API\n(FastAPI, JWT, /api/v1)','CLI\n(evaluate, seed, setup-demo)'],size=12)
down(305,330,'NormalizedRequest {tenant, profile, session, channel, text}')
# 2 orchestration
s.band(L,330,R-L,150,'2. Orchestration Layer (Supervisor)','#E8EAF6','#3949AB')
s.box(L+15,358,170,108,'Inbound handler\n(dedupe, per-sender\nrate limit, continue\nconversation)',size=12)
s.box(L+200,358,R-L-215,108,'Orchestrator: LangGraph turn graph\n\nunderstand (LLM)  ||  sentiment  ->  decide\n-> escalate | clarify | dispatch (parallel, depends_on) -> reply\nsession memory in PostgreSQL, per-stage timings',fill='#C5CAE9',size=12)
down(480,505,'typed Subtask + AgentContext  ->  AgentResult')
# 3 agents
s.band(L,505,R-L,120,'3. Specialist Agent Layer','#FFF8E1','#F9A825')
row(533,78,['Booking Agent\ncheck, create, modify,\ncancel, alternatives','Knowledge Agent (RAG)\ngrounded answer or\n"insufficient information"','Sentiment & Complaint\nAgent\n(every customer message)','Follow-Up Agent\n+ background worker\n(event driven)'],size=12)
down(625,650,'service calls (business rules enforced in code)')
# 4 services
s.band(L,650,R-L,150,'4. Domain Service Layer (configured by the business profile)','#FCE4EC','#D81B60')
row(678,48,['Auth &\nTenancy','Business\nProfiles','Bookings +\nAvailability','Knowledge\ningestion','Conversations'],size=12)
row(736,48,['Escalations','Follow-up\nqueue','Analytics','Evaluation\nharness','Channel\nrouting'],size=12)
down(800,825,'SQL (tenant-scoped)  /  vector queries  /  cache')
# 5 data
s.band(L,825,R-L,130,'5. Data Layer','#ECEFF1','#546E7A')
for i,t in enumerate(['PostgreSQL 18\nsource of truth,\nfollow-up queue','ChromaDB (embedded)\none collection\nper tenant','Redis\ncache, synthesized\naudio']):
    s.cyl(L+45+i*240,852,200,90,t,size=12)
# providers column
px=R+20; pw=W-px-20
s.band(px,170,pw,785,'External providers\n(behind interfaces)','#F3E5F5','#8E24AA',size=14)
provs=['LLM (gpt-4o-mini)\nOpenAI-compatible\nused by: Orchestrator,\nKnowledge Agent','Embeddings\nMiniLM-L6-v2\nused by: Knowledge','Sentiment model\nDistilBERT (ONNX)\nused by: Sentiment\nAgent','Speech: Whisper STT,\nOpenAI TTS\nused by: Voice\nwebhooks','Twilio voice + SMS\nused by: channels,\nFollow-Up, escalations','Mail server\nSMTP / IMAP\nused by: Email poller,\nFollow-Up']
for i,t in enumerate(provs): s.box(px+14,225+i*120,pw-28,92,t,size=12,fill='white',stroke='#8E24AA')
for y in (412,571,725):
    s.line([(R,y),(px,y)],dash=True)
for i,t in enumerate(['Cross-cutting: tenant isolation on every query (tenant from the JWT or the dialled number, never from model output),',
  'structured JSON logging with request IDs, graceful fallbacks on every external call, Alembic migrations, typed OpenAPI client.',
  'Dashed arrows: calls through provider interfaces (LLMClient, Embedder, SentimentClassifier, SpeechToText / TextToSpeech, Notifier).']):
    s.text(L,982+i*18,t,11,anchor='start',color='#37474F')
s.h=1045
s.save('architecture.svg','Software Architecture: AgentIQ Layered Multi-Agent System')
