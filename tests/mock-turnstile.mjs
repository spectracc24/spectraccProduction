// Stand-in for Cloudflare's siteverify endpoint (the sandbox cannot reach the real one). Records every request so tests can assert what the Worker sent.
import http from 'node:http';
let last = null;
http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/last') { res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify(last)); }
  let body = ''; req.on('data', c => body += c); req.on('end', () => {
    const p = Object.fromEntries(new URLSearchParams(body)); last = { ...p, method: req.method, path: req.url, ctype: req.headers['content-type'] };
    const success = p.secret === 'test-secret' && p.response === 'good-token';
    res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(success ? { success: true } : { success: false, 'error-codes': ['invalid-input-response'] }));
  });
}).listen(8899, '127.0.0.1', () => console.log('mock turnstile on 8899'));
