/* Μικρός τοπικός server για δοκιμές: `node serve.js` και μετά
   http://localhost:5173 . Δεν χρειάζεται για την παραγωγή -- το
   Cloudflare Pages σερβίρει τον φάκελο public/ όπως είναι. */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, 'public');
const PORT = +(process.env.PORT || process.argv[2]) || 5173;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp'
};

http.createServer((req, res) => {
  let rel = decodeURIComponent(req.url.split('?')[0]);
  if (rel === '/') rel = '/index.html';
  /* Όπως το Cloudflare: το /katalogos σερβίρει το katalogos.html. */
  else if (!path.extname(rel)) rel += '.html';

  const file = path.join(ROOT, rel);
  /* Να μη βγει κανείς έξω από το site/ με ../ */
  if (!file.startsWith(ROOT)) { res.writeHead(403).end('no'); return; }

  fs.readFile(file, (err, buf) => {
    if (err) {
      /* Όπως το Cloudflare: η σελίδα 404.html, με κωδικό 404. */
      fs.readFile(path.join(ROOT, '404.html'), (e2, page) => {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(e2 ? 'Δεν βρέθηκε' : page);
      });
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(buf);
  });
}).listen(PORT, () => console.log('http://localhost:' + PORT));
