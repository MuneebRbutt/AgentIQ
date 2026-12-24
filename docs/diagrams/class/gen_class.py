# Generates UML class diagrams as Graphviz DOT (three-compartment HTML tables).
import html
B='#1565C0'; F='#E3F2FD'; H='#BBDEFB'
def esc(s): return html.escape(s)
def cls(name, attrs=(), ops=(), stereo=None):
    head = (f'<FONT POINT-SIZE="10"><I>«{esc(stereo)}»</I></FONT><BR/>' if stereo else '') + f'<B>{esc(name)}</B>'
    rows = f'<TR><TD BGCOLOR="{H}" ALIGN="CENTER">{head}</TD></TR>'
    a = '<BR ALIGN="LEFT"/>'.join(esc(x) for x in attrs) + ('<BR ALIGN="LEFT"/>' if attrs else ' ')
    o = '<BR ALIGN="LEFT"/>'.join(esc(x) for x in ops) + ('<BR ALIGN="LEFT"/>' if ops else ' ')
    rows += f'<TR><TD ALIGN="LEFT" BALIGN="LEFT">{a}</TD></TR><TR><TD ALIGN="LEFT" BALIGN="LEFT">{o}</TD></TR>'
    return f'<<TABLE BORDER="0" CELLBORDER="1" CELLSPACING="0" CELLPADDING="4" COLOR="{B}" BGCOLOR="{F}">{rows}</TABLE>>'
def header(title, rankdir='TB', extra=''):
    return f'''digraph G {{
 graph [label=<<B>{esc(title)}</B>>, labelloc=t, fontsize=20, fontname="DejaVu Sans", rankdir={rankdir}, nodesep=0.35, ranksep=0.55, bgcolor=white, pad=0.3 {extra}];
 node [shape=plain, fontname="DejaVu Sans", fontsize=11];
 edge [color="{B}", fontname="DejaVu Sans", fontsize=10, arrowsize=0.8];
'''
# edge kinds
def inh(a,b): return f' "{a}" -> "{b}" [arrowhead=empty];\n'          # a inherits/implements b
def real(a,b): return f' "{b}" -> "{a}" [dir=back, arrowtail=empty, style=dashed];\n'
def comp(whole,part,lab='',m='',ml=1): return f' "{whole}" -> "{part}" [arrowtail=diamond, dir=back, label="{lab}", headlabel="{m}", minlen={ml}];\n'
def agg(whole,part,lab='',m=''): return f' "{whole}" -> "{part}" [arrowtail=odiamond, dir=back, label="{lab}", headlabel="{m}"];\n'
def assoc(a,b,lab=''): return f' "{a}" -> "{b}" [arrowhead=vee, label="{lab}"];\n'
def dep(a,b,lab=''): return f' "{a}" -> "{b}" [arrowhead=vee, style=dashed, label="{lab}"];\n'
def node(n,*a,**k): return f' "{n}" [label={cls(n,*a,**k)}];\n'

def write(fname, title, body, extra=''):
    open(fname,'w').write(header(title, extra=extra)+body+'}\n')

# (a) Orchestration core
b =node('Orchestrator',['- session_factory','- graph: TurnGraph','- notifier: Notifier','- clock: Clock','- settings: Settings'],['+ handle(request): TurnOutcome'])
b+=node('NormalizedRequest',['+ tenant_id, profile_id: UUID','+ session_id: UUID | None','+ channel: text|sms|voice|email','+ text: str','+ customer_phone: str | None'],stereo='Pydantic')
b+=node('TurnOutcome',['+ session_id: UUID','+ reply: str','+ outcome: answered|clarify|handoff','+ results: list[AgentResult]','+ timings: dict[str, ms]','+ handed_off: bool'],stereo='dataclass')
b+=node('TurnGraph',['- llm: LLMClient | None','nodes: understand, sentiment, decide,','escalate, clarify, dispatch,','run_agent, reply'],['+ ainvoke(state): TurnState'],stereo='LangGraph StateGraph')
b+=node('SessionMemory',['+ booking: dict | None','+ awaiting_confirmation: bool','+ clarifications: int','+ negative_streak: int','+ handed_off: bool'],['+ draft(): BookingSubtask'],stereo='Pydantic')
b+=node('Understanding',['+ subtasks: list[SubtaskSpec]','+ confirmation: yes|no|None','+ clarification_question','+ confidence: float'],stereo='Pydantic')
b+=node('Task',['+ id: str','+ agent: booking|knowledge','+ booking | knowledge subtask','+ depends_on: tuple[str]'],stereo='dataclass')
b+=node('LLMClient',[],['+ complete(messages, json): str'],stereo='interface')
b+=node('OpenAICompatibleClient',['+ model: str (gpt-4o-mini)','+ timeout: float'],['+ complete(...)'])
b+=dep('Orchestrator','NormalizedRequest','receives')+dep('Orchestrator','TurnOutcome','returns')
b+=comp('Orchestrator','TurnGraph','','1')+assoc('Orchestrator','SessionMemory','loads / saves')
b+=assoc('TurnGraph','LLMClient','understand, reply')+dep('TurnGraph','Understanding','parses')
b+=comp('Understanding','Task','','0..*')+real('OpenAICompatibleClient','LLMClient')
write('class-a-orchestrator.dot','Class Diagram (a): Orchestrator',b)

# (b) Agents and their contract
b =node('AgentContext',['+ tenant_id: UUID','+ profile: BusinessProfile','+ customer_phone: str | None'],stereo='frozen dataclass')
b+=node('AgentResult',['+ agent: str','+ status: AgentStatus','+ message: str','+ missing: list[str]','+ data: dict','+ alternatives: list'],stereo='Pydantic')
b+=node('AgentStatus',['COMPLETED','NEEDS_INFO','NEEDS_CONFIRMATION','UNAVAILABLE','REJECTED','NO_ANSWER'],stereo='enumeration')
b+=node('BookingAgent',[],['+ run(ctx, BookingSubtask): AgentResult'])
b+=node('BookingSubtask',['+ action: check|create|modify|cancel','+ service_id, party_size','+ date, time, nights','+ customer name / phone / email','+ reference: str','+ confirmed: bool = False'],stereo='Pydantic')
b+=node('KnowledgeAgent',[],['+ run(ctx, KnowledgeSubtask): AgentResult'])
b+=node('KnowledgeSubtask',['+ question: str'],stereo='Pydantic')
b+=node('SentimentAgent',['- min_confidence: float'],['+ run(ctx, SentimentSubtask): AgentResult'])
b+=node('SentimentSubtask',['+ text: str','+ negative_streak: int','+ escalation: EscalationRules'],stereo='Pydantic')
b+=node('FollowUpAgent',[],['+ for_booking(...): FollowUpPlan','+ for_conversation(...): FollowUpPlan'],stereo='pure, no I/O')
b+=node('PlannedMessage',['+ kind: confirmation|reminder|feedback','+ channel: sms|email','+ recipient, body','+ due_at: datetime'],stereo='dataclass')
for a,t in [('BookingAgent','BookingSubtask'),('KnowledgeAgent','KnowledgeSubtask'),('SentimentAgent','SentimentSubtask')]:
    b+=dep(a,t,'input')+dep(a,'AgentResult','returns')+dep(a,'AgentContext','trusts')
b+=assoc('AgentResult','AgentStatus')+dep('FollowUpAgent','PlannedMessage','plans 0..*')
write('class-b-agents.dot','Class Diagram (b): Specialist Agents and Agent Contract',b)

# (c) Domain services and data access
b =node('AuthService',[],['+ login(email, password)','+ authenticate(token): AuthContext','+ logout(ctx)'])
b+=node('ProfileService',[],['+ create(tenant, config)','+ update(tenant, id, config, version)','+ versions(tenant, id)'])
b+=node('BookingService',[],['+ check(profile, request)','+ create(profile, NewBooking): Booking','+ modify(booking, changes)','+ cancel(booking, actor)','+ find_for_customer(ref, phone)'])
b+=node('AvailabilityChecker',['- config: BusinessProfileConfig','- existing: list[Period]'],['+ check(request): Check','+ alternatives(request, 3): list[Check]'],stereo='pure, no DB')
b+=node('KnowledgeService',[],['+ upload(profile, Upload): UploadResult','+ search(profile, question): list[Passage]','+ delete(profile, id)','+ reindex(profile): int'])
b+=node('ChromaVectorStore',['one collection per tenant'],['+ add(tenant, profile, chunks, vectors)','+ search(tenant, profile, vector, k)','+ delete_document(tenant, id)'])
b+=node('Embedder',['+ name: str'],['+ embed(texts): list[vector]'],stereo='interface')
b+=node('MiniLMEmbedder',[],['+ embed(texts)'])
b+=node('EscalationService',[],['+ notify(id, config, notifier)','+ update(profile, id, status, note)'])
b+=node('FollowUpService',[],['+ list_recent(profile)','+ cancel(profile, id)'])
b+=assoc('BookingService','AvailabilityChecker','uses')+assoc('KnowledgeService','Embedder')+assoc('KnowledgeService','ChromaVectorStore')
b+=real('MiniLMEmbedder','Embedder')
b+=node('AsyncSession',['tenant-scoped queries:','scoped(select(Model), Model, tenant_id)'],['+ execute / scalar / commit'],stereo='SQLAlchemy, PostgreSQL')
for x in ['AuthService','ProfileService','BookingService','KnowledgeService','EscalationService','FollowUpService']: b+=dep(x,'AsyncSession')
write('class-c-services.dot','Class Diagram (c): Domain Services and Data Access',b)

# (d) Channels and provider interfaces
b =node('VoiceService',[],['+ incoming(params): TwiML','+ turn(params): TwiML','+ silence(params)','+ status(params)'])
b+=node('InboundHandler',[],['+ handle(Inbound): InboundResult'])
b+=node('EmailPoller',[],['+ poll_once()'])
b+=node('FollowUpWorker',[],['+ run_once(): PassReport'])
b+=node('Orchestrator',[],['+ handle(request): TurnOutcome'])
b+=node('Notifier',[],['+ send(Notice): Delivery'],stereo='interface')
b+=node('ChannelNotifier',['Twilio SMS + SMTP email'],['+ send(Notice)'])
b+=node('LogNotifier',[],['+ send(Notice)'])
b+=node('SentimentClassifier',[],['+ classify(text): SentimentScore'],stereo='interface')
b+=node('ModelSentimentClassifier',['DistilBERT, ONNX'],['+ classify(text)'])
b+=node('LexiconClassifier',[],['+ classify(text)'])
b+=node('SpeechToText',[],['+ transcribe(audio): str'],stereo='interface')
b+=node('TextToSpeech',[],['+ synthesize(text): bytes'],stereo='interface')
b+=node('WhisperTranscriber',[],['+ transcribe(audio)'])
b+=node('OpenAISpeech',[],['+ synthesize(text)'])
b+=assoc('VoiceService','Orchestrator','handle')+assoc('InboundHandler','Orchestrator','handle')+assoc('EmailPoller','InboundHandler')
b+=assoc('VoiceService','SpeechToText')+assoc('VoiceService','TextToSpeech')
b+=real('WhisperTranscriber','SpeechToText')+real('OpenAISpeech','TextToSpeech')
b+=assoc('FollowUpWorker','Notifier')+real('ChannelNotifier','Notifier')+real('LogNotifier','Notifier')
b+=assoc('Orchestrator','SentimentClassifier','via Sentiment Agent')+real('ModelSentimentClassifier','SentimentClassifier')+real('LexiconClassifier','SentimentClassifier')
write('class-d-channels-providers.dot','Class Diagram (d): Channels and Provider Interfaces',b)

# (e) Business profile configuration
b =node('BusinessProfile',['+ id, tenant_id: UUID','+ version: int','+ config: JSONB'],stereo='entity')
b+=node('BusinessProfileConfig',['+ name, description','+ domain: Domain','+ timezone, currency','+ opening_hours: dict[Weekday,','    list[OpeningInterval]]'],stereo='Pydantic, validated on save')
b+=node('Domain',['hotel','restaurant','clinic'],stereo='enumeration')
b+=node('Contact',['+ phone, email','+ address, website'])
b+=node('OpeningInterval',['+ opens: time','+ closes: time'])
b+=node('Service',['+ id, name','+ duration_minutes','+ price'])
b+=node('Resource',['+ id, name','+ kind (room / table / doctor)','+ quantity, capacity','+ service_ids'])
b+=node('BookingRules',['+ mode: time_slot | overnight','+ slot / duration minutes','+ check-in / check-out, max_nights','+ party size limits','+ notice and advance limits','+ cancellation_notice_hours','+ required_details'])
b+=node('CustomField',['+ key, label','+ required: bool'])
b+=node('EscalationRules',['+ negative_sentiment_threshold','+ keywords','+ negative_turns_in_a_row','+ max_clarification_attempts','+ notify_email / notify_phone','+ handoff_message'])
b+=node('FollowUpRules',['+ confirmation, feedback: bool','+ reminder_hours_before','+ channel: sms | email','+ message templates'])
b+=node('Policy',['+ title, text'])
b+=node('Faq',['+ question, answer'])
b+=node('Assistant',['+ greeting, tone','+ extra_instructions'])
b+=comp('BusinessProfile','BusinessProfileConfig','config','1')+assoc('BusinessProfileConfig','Domain')
for i,(p,m) in enumerate([('Contact','1'),('OpeningInterval','0..*'),('Policy','0..*'),('Faq','0..*'),('Assistant','1'),('Resource','1..*'),('BookingRules','1'),('EscalationRules','1'),('FollowUpRules','1'),('Service','1..*')]):
    b+=comp('BusinessProfileConfig',p,'',m, 1 if i<5 else 2)
b+=comp('BookingRules','CustomField','','0..*')+assoc('Resource','Service','offers')
write('class-e-business-profile.dot','Class Diagram (e): Business Profile Configuration',b)
