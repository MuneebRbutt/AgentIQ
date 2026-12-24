from svgkit import *
W,H=1200,1010; s=Svg(W,H)
def comp(x,y,w,h,name,sub=''):
    s.box(x,y,w,h,'',r=3)
    s.text(x+w/2,y+16,'«component»',11,italic=True)
    s.text(x+w/2,y+h/2+8,name+('\n'+sub if sub else ''),13,bold=False)
    ix=x+w-22; iy=y+6   # UML component icon
    s.el.append(f'<rect x="{ix}" y="{iy}" width="14" height="16" fill="white" stroke="{BLUE}"/><rect x="{ix-4}" y="{iy+3}" width="8" height="4" fill="white" stroke="{BLUE}"/><rect x="{ix-4}" y="{iy+9}" width="8" height="4" fill="white" stroke="{BLUE}"/>')
    return (x,y,w,h)
def lolli(x,y,label,up=True,anchor='middle',dy=-14):
    # provided interface: short stick + circle
    y2=y-18 if up else y+18
    s.line([(x,y),(x,y2)],arrow=False); s.el.append(f'<circle cx="{x}" cy="{y2}" r="7" fill="white" stroke="{BLUE}" stroke-width="1.6"/>')
    s.text(x+(12 if anchor=='start' else 0),y2+(dy if up else 16),label,11.5,anchor=anchor,color='#0D47A1')
    return (x,y2-7 if up else y2+7)
def use(pts): s.line(pts,dash=True,marker='open')
# components
dash=comp(430,60,260,60,'Operator Dashboard','(React SPA, typed client)')
api=comp(40,210,230,64,'REST API routers','(FastAPI, JWT)')
chn=comp(310,210,230,64,'Channel Adapters','(voice, SMS, email)')
ev =comp(580,210,230,64,'Evaluation Harness','(scenarios, baselines)')
fw =comp(850,210,230,64,'Follow-Up Worker','(Postgres queue)')
orc=comp(400,380,320,64,'Orchestrator','(LangGraph turn graph)')
bag=comp(110,560,240,64,'Booking Agent'); kag=comp(440,560,240,64,'Knowledge Agent'); sag=comp(770,560,240,64,'Sentiment Agent')
svc=[comp(40+i*212,730,195,64,n) for i,n in enumerate(['Auth & Tenancy','Business Profiles','Bookings','Knowledge Base','Escalations'])]
per=comp(60,900,400,64,'Persistence','(SQLAlchemy async, Alembic, PostgreSQL)')
prv=comp(560,900,620,64,'Provider Adapters','(LLM, embeddings, sentiment, speech, notifications)')
# provided interfaces
iREST=lolli(155,210,'REST /api/v1',anchor='start',dy=0)
iH=lolli(560,380,'Orchestrator.handle()',anchor='start',dy=0)
iAg=[lolli(230,560,'run(ctx, subtask)',anchor='start',dy=0),lolli(560,560,'run(ctx, subtask)',anchor='start',dy=0),lolli(890,560,'run(ctx, subtask)',anchor='start',dy=0)]
iBS=lolli(40+2*212+97,730,'BookingService',anchor='start',dy=0)
iRet=lolli(40+3*212+97,730,'Retriever',anchor='start',dy=0)
iDB=lolli(260,900,'AsyncSession (tenant-scoped)',anchor='start',dy=0)
names=['LLMClient','Embedder','SentimentClassifier','Speech','Notifier']
iP={n:lolli(572+i*135,900,n,anchor='start',dy=-1) for i,n in enumerate(names)}
# required interfaces (dashed «use» arrows to the lollipop)
use([(560,120),(560,160),(155,160),(iREST[0],iREST[1])])
use([(155,274),(155,320),(540,320),(iH[0]-6,iH[1])]); use([(425,274),(425,330),(550,330),(iH[0]-3,iH[1])]); use([(695,274),(695,330),(568,330),(iH[0]+3,iH[1])])
for (x,y) in iAg: use([(560,444),(560,480),(x,480),(x,y)])
use([(230,624),(230,660),(iBS[0],660),iBS]); use([(560,624),(560,650),(iRet[0],650),iRet])
use([(140,794),(140,840),(iDB[0],840),iDB]); use([(560,794),(560,850),(iDB[0]+5,850),(iDB[0]+5,iDB[1])])
use([(720,412),(1115,412),(1115,858),(iP['LLMClient'][0],860),iP['LLMClient']])
use([(767,794),(767,830),(iP['Embedder'][0],830),iP['Embedder']])
use([(1010,600),(1100,600),(1100,848),(iP['SentimentClassifier'][0],850),iP['SentimentClassifier']])
use([(965,274),(965,300),(1130,300),(1130,868),(iP['Notifier'][0],868),iP['Notifier']])
use([(310,250),(292,250),(292,700),(1145,700),(1145,862),(iP['Speech'][0],862),iP['Speech']])
s.text(20,995,'Lollipop = interface provided by a component; dashed open arrow = interface required (used) by a component. API routers also use the domain services directly.',11,anchor='start',color='#37474F')
s.save('component.svg','Component Diagram: AgentIQ')
