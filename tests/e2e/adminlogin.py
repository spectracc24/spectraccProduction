import json, hmac, hashlib, struct, time, base64, urllib.request
BASE='http://localhost:8810'
S=json.load(open('/tmp/admin-secrets.json'))
def totp(secret, off=0):
    key=base64.b32decode(secret+'='*((8-len(secret)%8)%8)); c=int(time.time()//30)+off
    h=hmac.new(key,struct.pack('>Q',c),hashlib.sha1).digest(); o=h[19]&15
    return str((struct.unpack('>I',h[o:o+4])[0]&0x7fffffff)%1000000).zfill(6)
def post(path, body, cookie=''):
    r=urllib.request.Request(BASE+path,data=json.dumps(body).encode(),headers={'content-type':'application/json','origin':BASE,'cookie':cookie,'cf-connecting-ip':'198.51.100.'+str(int(time.time())%200+20)})
    try: resp=urllib.request.urlopen(r)
    except urllib.error.HTTPError as e: return e.code, e.headers, e.read()
    return resp.status, resp.headers, resp.read()
import os
CACHE='/tmp/adm-cookie.json'
def _valid(ck):
    try:
        r=urllib.request.Request(BASE+'/api/admin/me',headers={'cookie':ck[0]['name']+'='+ck[0]['value']}); return urllib.request.urlopen(r).status==200
    except Exception: return False
def session_cookies():
    if os.path.exists(CACHE):
        ck=json.load(open(CACHE))
        if _valid(ck): return ck
    ck=_fresh(); json.dump(ck,open(CACHE,'w')); return ck
def _fresh():
    st,h,b=post('/api/admin/login',{'email':S['email'],'password':S['password'],'turnstileToken':'good-token'}); assert st==200,(st,b)
    pend=[v for k,v in urllib.request.urlopen(urllib.request.Request(BASE+'/api/admin/me')).headers.items()] if False else None
    import http.cookies
    setc=h.get_all('Set-Cookie')
    ck=setc[0].split(';')[0]
    for attempt in range(2):
        for off in (0,1,-1):
            st,h2,b2=post('/api/admin/mfa',{'code':totp(S['totp'],off)},ck)
            if st==200: break
        if st==200: break
        time.sleep(31); st,h,b=post('/api/admin/login',{'email':S['email'],'password':S['password'],'turnstileToken':'good-token'}); ck=h.get_all('Set-Cookie')[0].split(';')[0]
    assert st==200,(st,b2)
    full=[v.split(';')[0] for v in h2.get_all('Set-Cookie') if 'scc_session' in v][0]
    name,val=full.split('=',1); return [{'name':name,'value':val,'url':BASE,'secure':True,'httpOnly':True,'sameSite':'Strict'}]
