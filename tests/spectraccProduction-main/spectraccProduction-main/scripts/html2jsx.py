#!/usr/bin/env python3
"""One-off converter: static markup of the old index.html views -> JSX (server components).
Usage: html2jsx.py in.html > out.jsx-fragment   (dynamic placeholders are replaced separately by the caller)"""
import re, sys

SVG_ATTRS = {'stroke-width':'strokeWidth','stroke-linecap':'strokeLinecap','stroke-linejoin':'strokeLinejoin','fill-rule':'fillRule','clip-rule':'clipRule','stroke-dasharray':'strokeDasharray','stroke-opacity':'strokeOpacity','fill-opacity':'fillOpacity','stop-color':'stopColor','text-anchor':'textAnchor','font-size':'fontSize'}
ROUTES = {'#home':'/','#about':'/about','#team':'/team','#contact':'/contact','#find-us':'/find-us','#case-studies':'/case-studies','#projects':'/projects','#publications':'/publications','#courses':'/courses'}

def style_obj(s):
    out=[]
    for decl in [d for d in s.split(';') if d.strip()]:
        k,v=decl.split(':',1); k=k.strip(); v=v.strip().replace("'", "\\'")
        if k.startswith('--'): out.append(f"['{k}' as string]: '{v}'")
        else:
            k=re.sub(r'-([a-z])',lambda m:m.group(1).upper(),k); out.append(f"{k}: '{v}'")
    return '{{ '+', '.join(out)+' }}'

def convert(h):
    h=re.sub(r'<!--.*?-->','',h,flags=re.S)
    # anchors: internal -> <Link>, external stay <a>
    def anchor(m):
        attrs,inner=m.group(1),m.group(2)
        hm=re.search(r'href="([^"]*)"',attrs)
        if hm and hm.group(1) in ROUTES:
            attrs=attrs.replace(hm.group(0),f'href="{ROUTES[hm.group(1)]}"'); return f'<Link{attrs}>{inner}</Link>'
        return f'<a{attrs}>{inner}</a>'
    h=re.sub(r'<a\b([^>]*)>(.*?)</a>',anchor,h,flags=re.S)
    h=re.sub(r'\bclass="',' className="',h) if False else re.sub(r'(?<=\s)class=',"className=",h)
    h=re.sub(r'(?<=\s)for=',"htmlFor=",h)
    h=re.sub(r'(?<=\s)tabindex=',"tabIndex=",h)
    for k,v in SVG_ATTRS.items(): h=re.sub(r'(?<=\s)'+k+'=',v+'=',h)
    h=re.sub(r'style="([^"]*)"',lambda m:'style='+style_obj(m.group(1)),h)
    h=re.sub(r'<(br|hr|img|input)\b([^>]*?)(?<!/)>',r'<\1\2 />',h)
    return h

if __name__=='__main__':
    print(convert(open(sys.argv[1]).read()))
