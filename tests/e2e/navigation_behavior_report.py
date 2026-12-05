import json
d=json.load(open('/tmp/behav.json'))
def summarize(side):
    L=d[side]['log']; marks=[]
    for e in L:
        if not marks or marks[-1][0]!=e['m']: marks.append((e['m'],[]))
        marks[-1][1].append(e)
    print(f"\n######## {side.upper()}")
    print(f"  {'step':26}{'blank ms':>9}{'fade ms':>9}{'loader ms':>10}{'scroll travel px':>18}{'  start->end y':>16}")
    for m,fr in marks:
        if m=='boot': continue
        def span(pred):
            xs=[e['t'] for e in fr if pred(e)]; return (xs[-1]-xs[0]) if xs else 0
        trav=sum(abs(fr[i]['y']-fr[i-1]['y']) for i in range(1,len(fr)))
        print(f"  {m:26}{span(lambda e:e['op']<0.05):>9}{span(lambda e:e['op']<0.99):>9}{span(lambda e:e['loading'] or e['top']):>10}{trav:>18}{str(fr[0]['y'])+'->'+str(fr[-1]['y']):>16}")
for s in ('static','next'): summarize(s)
