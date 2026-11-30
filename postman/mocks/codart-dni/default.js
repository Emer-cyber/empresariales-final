/** Codart contract fixture. Every identity below is fictional and local-only. */
const http = require('http');
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url || '', 'http://localhost').pathname;
  const match = pathname.match(/^\/api\/v1\/consultas\/reniec\/dni\/(\d{8})$/);
  const json = (status, data) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); };
  if (req.method !== 'GET' || !match) return json(501, { error: 'Outside this fixture contract' });
  if (req.headers.authorization !== 'Bearer simulation-token') return json(401, { success: false });
  const dni = match[1];
  if (dni === '00000000') return json(422, { success: false, message: 'Invalid DNI' });
  if (dni === '00000002') return json(404, { success: false });
  if (dni === '00000003') return json(401, { success: false });
  if (dni === '00000004') return json(429, { success: false });
  if (dni === '00000005') return json(503, { success: false });
  if (dni === '00000006') { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end('<html>Provider failure</html>'); }
  const success = () => json(200, { success: true, result: { dni, first_name: 'PACIENTE', first_last_name: 'DEMOSTRACIÓN', second_last_name: 'FICTICIA', birth_date: '2000-01-01' } });
  if (dni === '00000007') return setTimeout(success, 2000);
  if (dni === '00000001') return success();
  return json(501, { error: 'DNI not included in the local fixture' });
});
server.listen(process.env.PORT || 4019);
