"""Entity-relationship diagram (core tables only), crow's-foot notation, no title in the canvas."""
import subprocess

E = {
 'tenants': ['id PK', 'name'],
 'operators': ['id PK', 'tenant_id FK', 'email', 'password_hash', 'locked_until'],
 'business_profiles': ['id PK', 'tenant_id FK', 'name', 'domain'],
 'knowledge_documents': ['id PK', 'profile_id FK', 'filename', 'chunk_count'],
 'customers': ['id PK', 'tenant_id FK', 'name', 'phone', 'email'],
 'bookings': ['id PK', 'profile_id FK', 'customer_id FK', 'reference', 'resource_id', 'status'],
 'booking_events': ['id PK', 'booking_id FK', 'kind', 'actor'],
 'interactions': ['id PK', 'profile_id FK', 'channel', 'status', 'needs_review'],
 'turns': ['id PK', 'interaction_id FK', 'seq', 'role', 'text'],
 'sentiment_records': ['id PK', 'interaction_id FK', 'label', 'confidence'],
 'escalations': ['id PK', 'interaction_id FK', 'status', 'handled_by'],
 'follow_up_tasks': ['id PK', 'booking_id FK', 'interaction_id FK', 'kind', 'channel', 'status'],
}
R = [('tenants', 'operators'), ('tenants', 'business_profiles'), ('tenants', 'customers'),
     ('business_profiles', 'knowledge_documents'), ('business_profiles', 'bookings'),
     ('business_profiles', 'interactions'), ('customers', 'bookings'), ('bookings', 'booking_events'),
     ('interactions', 'turns'), ('interactions', 'sentiment_records'), ('interactions', 'escalations'),
     ('bookings', 'follow_up_tasks'), ('interactions', 'follow_up_tasks')]


def table(name, cols):
    rows = ''.join(
        f'<TR><TD ALIGN="LEFT" BALIGN="LEFT" CELLPADDING="4"><FONT POINT-SIZE="15" COLOR="{"#1D4ED8" if "PK" in c else ("#7C3AED" if "FK" in c else "#334155")}">'
        f'{"<B>" if "PK" in c else ""}{c.replace(" PK","  (PK)").replace(" FK","  (FK)")}{"</B>" if "PK" in c else ""}</FONT></TD></TR>'
        for c in cols)
    return (f'  {name} [label=<<TABLE BORDER="1" COLOR="#3B6FD8" CELLBORDER="0" CELLSPACING="0" STYLE="ROUNDED" BGCOLOR="#FFFFFF">'
            f'<TR><TD BGCOLOR="#DCE7FF" CELLPADDING="5"><B><FONT POINT-SIZE="16" COLOR="#1E293B">{name}</FONT></B></TD></TR>'
            f'{rows}</TABLE>>];\n')


dot = ('digraph ERD {\n  graph [rankdir=TB, bgcolor="white", pad="0.25", nodesep="0.35", ranksep="0.55", splines=true];\n'
       '  node [shape=plaintext, fontname="Inter"];\n'
       '  edge [color="#64748B", penwidth=1.2, dir=both, arrowtail=teetee, arrowhead=crowodot, arrowsize=0.8];\n')
for n, c in E.items():
    dot += table(n, c)
dot += '  {rank=same; operators; business_profiles; customers}\n'
dot += '  {rank=same; knowledge_documents; interactions; bookings}\n'
for a, b in R:
    dot += f'  {a} -> {b};\n'
dot += '}\n'
open('dot/erd.dot', 'w').write(dot)
subprocess.run(['dot', '-Tsvg', 'dot/erd.dot', '-o', 'svg/erd.svg'], check=True)
print('ok')
