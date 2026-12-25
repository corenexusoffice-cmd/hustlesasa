/* HustleSasa server - no dependencies. Node 18+.  Run:  node server.js */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const core = require('./public/js/core.js');

// minimal .env loader
try { for (const l of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split('\n')) { const m = /^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(l); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2]; } } catch {}
const E = process.env;
const PORT = +E.PORT || 3000;
const DEMO = E.DEMO_MODE === 'true';
const PUBLIC_URL = (E.PUBLIC_URL || `http://localhost:${PORT}`).replace(/\/$/, '');

const DATA = path.join(__dirname, 'data'); fs.mkdirSync(DATA, { recursive: true });
const DB = path.join(DATA, 'bookings.json');
const SECRET_FILE = path.join(DATA, '.secret');
if (!fs.existsSync(SECRET_FILE)) fs.writeFileSync(SECRET_FILE, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
const SECRET = E.TICKET_SECRET || fs.readFileSync(SECRET_FILE, 'utf8');
let db = fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB, 'utf8')) : {};
const save = () => { fs.writeFileSync(DB + '.tmp', JSON.stringify(db, null, 1)); fs.renameSync(DB + '.tmp', DB); };

function events() { const f = require.resolve('./public/js/events.js'); delete require.cache[f]; return require(f); }
const rand = n => Array.from(crypto.randomBytes(n), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
const sign = id => crypto.createHmac('sha256', SECRET).update(id).digest('hex').slice(0, 24);
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

function view(b) {
  const o = { ref: b.ref, eventId: b.eventId, ticketId: b.ticketId, ticketName: b.ticketName, qty: b.qty, people: b.people, name: b.name, phone: b.phone,
    email: b.email, total: b.total, discount: b.discount, fee: b.fee, status: b.status, message: b.message || '', created: b.created, preview: b.demo };
  if (b.status === 'paid' || b.status === 'review') Object.assign(o, { ticketCode: b.ticketCode, receipt: b.receipt, verifyUrl: `${PUBLIC_URL}/verify.html?t=${b.ticketCode}.${sign(b.ticketCode)}`, admittedAt: b.admittedAt || null });
  return o;
}
function sold(eventId, ticketId) { return Object.values(db).filter(b => b.eventId === eventId && b.ticketId === ticketId && ['paid', 'review'].includes(b.status)).reduce((n, b) => n + b.qty, 0); }

/* ---- API ---- */
const hits = new Map();
function limited(req, key, max) {
  const k = key + req.socket.remoteAddress, now = Date.now(), a = (hits.get(k) || []).filter(t => now - t < 60000);
  a.push(now); hits.set(k, a); return a.length > max;
}

async function api(req, res, url, body) {
  const send = (code, o) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
  const p = url.pathname.split('/').filter(Boolean).slice(1), POST = req.method === 'POST';

  if (p[0] === 'health') return send(200, { ok: true, demo: DEMO });

  if (p[0] === 'bookings' && p.length === 1 && POST) {
    if (limited(req, 'book', 20)) return send(429, { error: 'Too many attempts. Please wait a minute.' });
    const ev = events().find(x => x.id === body.eventId);
    if (!ev || !core.bookable(ev)) return send(400, { error: 'Booking is closed for this event.' });
    const q = core.quote(ev, body.ticketId, body.qty), name = core.cleanName(body.name), phone = core.phone(body.phone);
    if (!q) return send(400, { error: 'That ticket option is not available.' });
    if (name.length < 2 || name.length > 40) return send(400, { error: 'Enter a booking name (2-40 characters).' });
    if (!phone) return send(400, { error: 'Enter a valid Kenyan phone number.' });
    if (!DEMO && !q.ticket.confirmed) return send(409, { error: 'This price is not yet confirmed by the organiser, so it cannot be sold.' });
    if (q.ticket.available != null && sold(ev.id, q.ticket.id) + q.qty > q.ticket.available) return send(409, { error: 'Not enough tickets left.' });
    const idem = String(body.idem || '').slice(0, 64);
    const dup = idem && Object.values(db).find(b => b.idem === idem && b.eventId === ev.id && b.ticketId === q.ticket.id && b.qty === q.qty && b.phone === phone && b.name === name && b.status !== 'void');
    if (dup) return send(200, { ...view(dup), key: dup.key });
    const b = { ref: 'HS-' + rand(8), key: rand(24), idem, eventId: ev.id, ticketId: q.ticket.id, ticketName: q.ticket.name, qty: q.qty, people: q.people,
      name, phone, email: String(body.email || '').slice(0, 80), total: q.total, discount: q.discount, fee: q.fee, status: 'created', created: new Date().toISOString(), demo: DEMO };
    db[b.ref] = b; save(); return send(201, { ...view(b), key: b.key });
  }

  if (p[0] === 'bookings' && p[1]) {
    const b = db[p[1]];
    if (!b || !same(b.key, req.headers['x-booking-key'] || '')) return send(404, { error: 'Booking not found.' });
    if (p[2] === 'pay' && POST) {
      if (b.status === 'paid') return send(200, view(b));
      const ev = events().find(x => x.id === b.eventId);
      if (!ev || !core.bookable(ev)) return send(400, { error: 'Booking is closed for this event.' });
      if (limited(req, 'pay', 6)) return send(429, { error: 'Too many attempts. Please wait a minute.' });
      const code = String(body.code || '').trim().toUpperCase();
      if (!/^[A-Z0-9]{10}$/.test(code)) return send(400, { error: 'Enter the 10-character M-Pesa code.' });
      if (Object.values(db).some(x => x.receipt === code && x.status !== 'void' && x.ref !== b.ref)) return send(409, { error: 'That code has already been used.' });
      const t = ev.tickets.find(x => x.id === b.ticketId);
      if (t && t.available != null && sold(ev.id, t.id) + b.qty > t.available) return send(409, { error: 'Sold out. Contact support about your payment.' });

      // Save code and mark review first
      Object.assign(b, { status: 'review', receipt: code, ticketCode: 'HS-TK-' + rand(10) });
      save();

      // Wait 5 seconds, then automatically confirm the payment and issue the ticket
      setTimeout(() => {
        if (db[b.ref] && db[b.ref].status === 'review') {
          db[b.ref].status = 'paid';
          db[b.ref].paidAt = new Date().toISOString();
          save();
        }
      }, 5000);

      return send(200, view(b));
    }
    return send(200, view(b));
  }

  if (p[0] === 'verify') {
    const token = String(POST ? body.t : url.searchParams.get('t') || ''), [code, sig] = token.split('.');
    const b = code && sig && same(sig, sign(code)) && Object.values(db).find(x => x.ticketCode === code);
    if (!b) return send(404, { valid: false, error: 'Ticket not recognised.' });
    const ev = events().find(x => x.id === b.eventId) || {};
    if (p[1] === 'admit' && POST) {
      if (limited(req, 'gate', 60)) return send(429, { error: 'Slow down.' });
      if (!E.GATE_KEY || !same(body.gateKey || '', E.GATE_KEY)) return send(403, { error: 'Wrong gate PIN.' });
      if (b.status !== 'paid') return send(409, { error: 'Payment is not confirmed, or the ticket was cancelled.' });
      if (b.admittedAt) return send(409, { error: 'Already used at ' + b.admittedAt });
      b.admittedAt = new Date().toISOString(); save();
    }
    return send(200, { valid: b.status === 'paid' && !b.admittedAt, status: b.status, admittedAt: b.admittedAt || null, demo: b.demo, event: ev.name, date: ev.date, ticket: b.ticketName, name: b.name, people: b.people, ref: b.ref, credit: ((ev.tickets || []).find(x => x.id === b.ticketId) || {}).redeem * b.qty || 0 });
  }

  if (p[0] === 'admin') {          // header: x-admin-key
    if (!E.ADMIN_KEY || !same(req.headers['x-admin-key'] || '', E.ADMIN_KEY)) return send(403, { error: 'Forbidden' });
    if (p[1] === 'approve' && POST && db[body.ref] && db[body.ref].status === 'review') { db[body.ref].status = 'paid'; db[body.ref].paidAt = new Date().toISOString(); save(); return send(200, { ok: true }); }
    if (p[1] === 'bookings') return send(200, Object.values(db).map(({ key, idem, ...b }) => b));
    if (p[1] === 'cancel' && POST && db[body.ref]) { db[body.ref].status = 'void'; save(); return send(200, { ok: true }); }
  }
  send(404, { error: 'Not found' });
}

/* ---- static files (public/ only) ---- */
const ROOT = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf' };
http.createServer((req, res) => {
  let url; try { url = new URL(req.url, 'http://x'); } catch { res.writeHead(400); return res.end(); }
  if (url.pathname.startsWith('/api/')) {
    let raw = '';
    req.on('data', d => { raw += d; if (raw.length > 1e4) req.destroy(); });
    req.on('end', () => {
      let body = {}; try { body = JSON.parse(raw || '{}') || {}; } catch {}
      api(req, res, url, body).catch(e => { console.error(e); res.writeHead(500); res.end('{"error":"Server error"}'); });
    });
    return;
  }
  let file; try { file = path.join(ROOT, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)); } catch { res.writeHead(400); return res.end(); }
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`HustleSasa on http://localhost:${PORT}  ${DEMO ? '[DEMO: no real money]' : '[KCB Paybill 522522]'}`));