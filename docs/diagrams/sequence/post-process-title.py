import sys,re
for p in sys.argv[1:]:
    s=open(p).read()
    s=re.sub(r'(<text)([^>]*?>)(SD-\d+:)', r'\1 font-weight="bold" font-size="22"\2\3', s, count=1)
    open(p,'w').write(s)
