import sys
from PIL import Image, ImageChops
tag=sys.argv[1] if len(sys.argv)>1 else 'd'
names=['home','about','team','case-studies','projects','publications','courses','course-detail','contact','find-us']
print(f"{'page':14}{'static':>12}{'next':>12}{'diff px %':>11}   rows with diff (y ranges)")
for n in names:
    a=Image.open(f'/tmp/shots/static/{n}-{tag}.png').convert('RGB'); b=Image.open(f'/tmp/shots/next/{n}-{tag}.png').convert('RGB')
    h=min(a.height,b.height); A=a.crop((0,0,a.width,h)); B=b.crop((0,0,b.width,h))
    d=ImageChops.difference(A,B).convert('L').point(lambda v:255 if v>24 else 0)
    bbox=d.getbbox(); cnt=sum(1 for v in d.getdata() if v)
    pct=100*cnt/(A.width*h)
    # row bands
    rows=[y for y in range(0,h,20) if d.crop((0,y,d.width,min(h,y+20))).getbbox()]
    bands=[];s=None;prev=None
    for y in rows:
        if s is None: s=prev=y
        elif y-prev<=60: prev=y
        else: bands.append((s,prev+20)); s=prev=y
    if s is not None: bands.append((s,prev+20))
    print(f"{n:14}{a.height:>12}{b.height:>12}{pct:>10.2f}%   {bands[:8]}")
    if pct>0.05:
        Image.merge('RGB',(A.convert('L'),B.convert('L'),B.convert('L'))).save(f'/tmp/shots/diff-{n}-{tag}.png')
