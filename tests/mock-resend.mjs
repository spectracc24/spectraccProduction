// Stand-in for Resend's /emails endpoint. Keeps every message so tests can read the 6-digit code that was "emailed".
//   GET /last?to=<address>  -> the newest message sent to that address (or null)      GET /count -> how many were sent
import http from 'node:http';
const sent = [];
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); res.setHeader('content-type', 'application/json');
  if (req.method === 'GET' && u.pathname === '/last') { const to = u.searchParams.get('to'); return res.end(JSON.stringify([...sent].reverse().find(m => m.to.includes(to)) ?? null)); }
  if (req.method === 'GET' && u.pathname === '/count') return res.end(JSON.stringify(sent.length));
  let body = ''; req.on('data', c => body += c); req.on('end', () => {
    if (req.headers.authorization !== 'Bearer re_test') { res.statusCode = 401; return res.end('{"error":"bad key"}'); }
    try { sent.push(JSON.parse(body)); res.end('{"id":"mock"}'); } catch { res.statusCode = 400; res.end('{}'); }
  });
}).listen(8898, '127.0.0.1', () => console.log('mock resend on 8898'));
