// Old site used #hash routes. The server never sees a hash, so a tiny inline script on "/" forwards old links to the new paths.
// Only exact old route names are forwarded; other hashes (e.g. in-page anchors) are left alone.
export const LEGACY_HASH_SCRIPT = `(function(){try{
var l=location;if(l.pathname!=='/'||!l.hash)return;
var h=l.hash.slice(1),p=h.split('/'),k=p[0],m={'home':'/','about':'/about','team':'/team','case-studies':'/case-studies','projects':'/projects','publications':'/publications','courses':'/courses','contact':'/contact','find-us':'/find-us','map':'/'},t=null;
if(k==='course-detail'&&p[1]){t='/courses/'+encodeURIComponent(decodeURIComponent(p[1].split('?')[0]))}else if(Object.prototype.hasOwnProperty.call(m,k)){t=m[k]}
if(t&&t!==l.pathname)l.replace(t)}catch(e){}})();`;
