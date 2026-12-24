import html
B='#1565C0'; F='#E3F2FD'; H='#BBDEFB'
T = {  # table: [(column, type, key)]  key: PK, FK, UQ, ''
 'tenants':[('id','uuid','PK'),('name','varchar(200)',''),('created_at','timestamptz','')],
 'operators':[('id','uuid','PK'),('tenant_id','uuid','FK'),('email','varchar(320)','UQ'),('full_name','varchar(200)',''),('password_hash','varchar(100)',''),('is_active','boolean',''),('failed_login_attempts','int',''),('locked_until','timestamptz',''),('last_login_at','timestamptz','')],
 'operator_sessions':[('id','uuid','PK'),('operator_id','uuid','FK'),('expires_at','timestamptz',''),('revoked_at','timestamptz',''),('last_seen_at','timestamptz','')],
 'business_profiles':[('id','uuid','PK'),('tenant_id','uuid','FK'),('name','varchar(200)',''),('domain','varchar(20)',''),('config','jsonb',''),('version','int',''),('updated_at','timestamptz','')],
 'business_profile_versions':[('id','uuid','PK'),('profile_id','uuid','FK'),('version','int','UQ'),('config','jsonb',''),('saved_by','uuid','FK')],
 'customers':[('id','uuid','PK'),('tenant_id','uuid','FK'),('name','varchar(200)',''),('phone','varchar(32)',''),('phone_key','varchar(10)','UQ'),('email','varchar(320)','')],
 'bookings':[('id','uuid','PK'),('tenant_id','uuid','FK'),('profile_id','uuid','FK'),('customer_id','uuid','FK'),('reference','varchar(12)','UQ'),('service_id','varchar(50)',''),('resource_id','varchar(50)',''),('party_size','int',''),('starts_at','timestamptz',''),('ends_at','timestamptz',''),('status','confirmed | cancelled',''),('details','jsonb',''),('source','agent | dashboard',''),('cancelled_at','timestamptz','')],
 'booking_events':[('id','uuid','PK'),('booking_id','uuid','FK'),('seq','bigint identity','UQ'),('kind','created | modified | cancelled',''),('actor','varchar(80)',''),('changes','jsonb',''),('followed_up_at','timestamptz','')],
 'knowledge_documents':[('id','uuid','PK'),('tenant_id','uuid','FK'),('profile_id','uuid','FK'),('filename','varchar(255)','UQ'),('content_type','varchar(100)',''),('size_bytes','int',''),('sha256','varchar(64)',''),('text','text',''),('chunk_count','int',''),('uploaded_by','uuid','FK')],
 'interactions':[('id','uuid','PK'),('tenant_id','uuid','FK'),('profile_id','uuid','FK'),('channel','text | sms | voice | email',''),('customer_phone','varchar(32)',''),('customer_email','varchar(320)',''),('status','open | handed_off | closed',''),('memory','jsonb',''),('turn_count','int',''),('needs_review','boolean',''),('followed_up_at','timestamptz','')],
 'turns':[('id','uuid','PK'),('tenant_id','uuid','FK'),('interaction_id','uuid','FK'),('seq','int','UQ'),('role','customer | assistant',''),('text','text',''),('data','jsonb (agents, timings)','')],
 'sentiment_records':[('id','uuid','PK'),('tenant_id','uuid','FK'),('interaction_id','uuid','FK'),('turn_seq','int','UQ'),('label','negative | neutral | positive',''),('confidence','float',''),('scores','jsonb',''),('model','varchar(200)',''),('low_confidence','boolean',''),('complaint','boolean',''),('reasons','jsonb','')],
 'escalations':[('id','uuid','PK'),('tenant_id','uuid','FK'),('profile_id','uuid','FK'),('interaction_id','uuid','FK'),('turn_seq','int',''),('reasons','jsonb',''),('customer_message','text',''),('customer_phone','varchar(32)',''),('sentiment_label','varchar(20)',''),('status','open | acknowledged | resolved',''),('notification','none | logged | sent | failed',''),('note','text',''),('handled_by','uuid','FK')],
 'follow_up_tasks':[('id','uuid','PK'),('tenant_id','uuid','FK'),('profile_id','uuid','FK'),('kind','confirmation | reminder | feedback | escalation',''),('booking_id','uuid','FK'),('interaction_id','uuid','FK'),('escalation_id','uuid','FK'),('channel','sms | email',''),('recipient','varchar(320)',''),('subject','varchar(200)',''),('body','text',''),('due_at','timestamptz',''),('status','pending | sent | logged | failed | cancelled',''),('attempts','int',''),('sent_at','timestamptz','')],
 'inbound_messages':[('id','uuid','PK'),('tenant_id','uuid','FK'),('profile_id','uuid','FK'),('interaction_id','uuid','FK'),('channel','sms | email',''),('external_id','varchar(255)','UQ'),('sender','varchar(320)','')],
 'email_addresses':[('id','uuid','PK'),('tenant_id','uuid','FK'),('profile_id','uuid','FK'),('address','varchar(320)','UQ')],
 'phone_numbers':[('id','uuid','PK'),('tenant_id','uuid','FK'),('profile_id','uuid','FK'),('number','varchar(20)','UQ')],
 'voice_calls':[('id','uuid','PK'),('tenant_id','uuid','FK'),('profile_id','uuid','FK'),('interaction_id','uuid','FK'),('call_sid','varchar(64)','UQ'),('status','in_progress | ended',''),('end_reason','varchar(20)',''),('silences','int',''),('timings','jsonb',''),('started_at','timestamptz',''),('ended_at','timestamptz','')],
}
# (child, fk column, parent, optional?)
R = [('operators','tenant_id','tenants',0),('operator_sessions','operator_id','operators',0),('business_profiles','tenant_id','tenants',0),
 ('business_profile_versions','profile_id','business_profiles',0),('business_profile_versions','saved_by','operators',1),('customers','tenant_id','tenants',0),
 ('bookings','profile_id','business_profiles',0),('bookings','customer_id','customers',0),('booking_events','booking_id','bookings',0),
 ('knowledge_documents','profile_id','business_profiles',0),('knowledge_documents','uploaded_by','operators',1),('interactions','profile_id','business_profiles',0),
 ('turns','interaction_id','interactions',0),('sentiment_records','interaction_id','interactions',0),('escalations','profile_id','business_profiles',0),
 ('escalations','interaction_id','interactions',0),('escalations','handled_by','operators',1),('follow_up_tasks','profile_id','business_profiles',0),
 ('follow_up_tasks','booking_id','bookings',1),('follow_up_tasks','interaction_id','interactions',1),('follow_up_tasks','escalation_id','escalations',1),
 ('inbound_messages','profile_id','business_profiles',0),('inbound_messages','interaction_id','interactions',1),('email_addresses','profile_id','business_profiles',0),
 ('phone_numbers','profile_id','business_profiles',0),('voice_calls','profile_id','business_profiles',0),('voice_calls','interaction_id','interactions',0)]
def table(name, cols=True, ghost=False):
    fill = '#F5F5F5' if ghost else F
    rows=f'<TR><TD BGCOLOR="{"#E0E0E0" if ghost else H}" COLSPAN="3"><B>{name}</B></TD></TR>'
    if cols:
        for c,t,k in T[name]:
            kk = f'<B>{k}</B>' if k else ''
            cc = f'<U>{c}</U>' if k=='PK' else c
            rows+=f'<TR><TD ALIGN="LEFT" WIDTH="26">{kk}</TD><TD ALIGN="LEFT">{cc}</TD><TD ALIGN="LEFT"><FONT COLOR="#455A64">{html.escape(t)}</FONT></TD></TR>'
    return f'"{name}" [label=<<TABLE BORDER="0" CELLBORDER="1" CELLSPACING="0" CELLPADDING="3" COLOR="{B if not ghost else "#9E9E9E"}" BGCOLOR="{fill}">{rows}</TABLE>>];\n'
def edge(child, col, parent, opt, label=True):
    # crow's foot: parent side exactly one (or zero-or-one), child side zero-or-many
    tail = 'teeodot' if opt else 'teetee'
    lab = f', label="{col}"' if label else ''
    return f'"{parent}" -> "{child}" [dir=both, arrowtail={tail}, arrowhead=crowodot{lab}];\n'
def graph(title, tables, ghosts=(), cols=True, labels=True, extra=''):
    s=f'''digraph ER {{
 graph [label=<<B>{title}</B>{'<BR/><FONT POINT-SIZE="11">Audit timestamps (created_at, updated_at) and a few secondary columns are omitted.</FONT>' if cols else ''}>, labelloc=t, fontsize=20, fontname="DejaVu Sans", rankdir=LR, nodesep=0.3, ranksep=0.9, pad=0.3, bgcolor=white {extra}];
 node [shape=plain, fontname="DejaVu Sans", fontsize=11];
 edge [color="{B}", fontname="DejaVu Sans", fontsize=10, arrowsize=0.9];
'''
    for t in tables: s+=table(t, cols)
    for t in ghosts: s+=table(t, False, ghost=True)
    shown=set(tables)|set(ghosts)
    for c,col,p,o in R:
        if c in shown and p in shown and (c in tables or p in tables): s+=edge(c,col,p,o,labels)
    return s+'}\n'
allt=list(T)
open('er-0-overview.dot','w').write(graph('ER Diagram (overview): AgentIQ PostgreSQL Schema', allt, cols=False, labels=False, extra=', ranksep=0.6'))
open('er-1-tenancy-profiles-knowledge.dot','w').write(graph('ER Diagram (a): Tenancy, Operators, Profiles and Knowledge',
  ['tenants','operators','operator_sessions','business_profiles','business_profile_versions','knowledge_documents']))
open('er-2-bookings-conversations.dot','w').write(graph('ER Diagram (b): Customers, Bookings and Conversations',
  ['customers','bookings','booking_events','interactions','turns','sentiment_records'], ghosts=['business_profiles']))
open('er-3-escalations-followups.dot','w').write(graph('ER Diagram (c): Escalations and Follow-Ups',
  ['escalations','follow_up_tasks'], ghosts=['business_profiles','interactions','bookings','operators']))
open('er-4-channels.dot','w').write(graph('ER Diagram (d): Phone, SMS and Email Channels',
  ['inbound_messages','email_addresses','phone_numbers','voice_calls'], ghosts=['business_profiles','interactions']))
