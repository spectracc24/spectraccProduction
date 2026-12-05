import json, difflib, sys, re
tag=sys.argv[1] if len(sys.argv)>1 else 'd'
d=json.load(open(f'/tmp/cmp-{tag}.json'))
norm=lambda s:[re.sub(r'\s+',' ',l).strip() for l in s.split('\n') if l.strip()]
for name in ['home','about','team','case-studies','projects','publications','courses','course-detail','contact','find-us']:
    s,n=d[f'static/{name}'],d[f'next/{name}']
    print(f"\n=== {name}   height static={s['h']} next={n['h']}   title: [{s['title']}] vs [{n['title']}]")
    for part in ('header','footer','view'):
        a,b=norm(s[part]),norm(n[part])
        if a==b: print(f"  {part}: identical text ({len(a)} lines)"); continue
        diff=[l for l in difflib.unified_diff(a,b,'static','next',lineterm='',n=0) if not l.startswith(('---','+++','@@'))]
        print(f"  {part}: {len(diff)} differing lines")
        for l in diff[:14]: print('     ',l[:150])
    for side in ('static','next'):
        e=d[f'{side}/{name}']['errs']
        if e: print(f"  {side} console/page errors:", e[:3])
