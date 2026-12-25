/* Shared shell, storage, API and effects. */
var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
var CFG = window.HS_CONFIG, EVENTS = window.HS_EVENTS;
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function kes(n) { return 'KSh ' + Number(n).toLocaleString('en-KE'); }
var mem = {};
var store = {
  get: function (k, d) { try { var v = localStorage.getItem('hs.' + k); return v ? JSON.parse(v) : (k in mem ? mem[k] : d); } catch (e) { return k in mem ? mem[k] : d; } },
  set: function (k, v) { mem[k] = v; try { localStorage.setItem('hs.' + k, JSON.stringify(v)); } catch (e) {} }
};
function eventById(id) { return EVENTS.filter(function (e) { return e.id === id; })[0]; }
function poster(e) { return 'assets/posters/' + e.id + '.jpg'; }
function photo(p, thumb) { return 'assets/' + (thumb ? 'thumbs/' : 'photos/') + p + '.jpg'; }
function fmtDate(d, opt) { return new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: 'Africa/Nairobi' }, opt || { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })).format(new Date(d + 'T12:00:00+03:00')); }
function fromPrice(e) { return Math.min.apply(null, e.tickets.map(function (t) { return t.price; })); }
function startsAt(e) {
  var m = /(\d+):(\d+)\s*(AM|PM)/i.exec(e.start || ''), h = 18, min = 0;
  if (m) { h = (+m[1] % 12) + (/pm/i.test(m[3]) ? 12 : 0); min = +m[2]; }
  return new Date(e.date + 'T' + ('0' + h).slice(-2) + ':' + ('0' + min).slice(-2) + ':00+03:00');
}
function liveEvents() { return EVENTS.filter(function (e) { return !HS.isPast(e); }).sort(function (a, b) { return startsAt(a) - startsAt(b) || (b.featured - a.featured); }); }
function statusLabel(e) {
  if (HS.isPast(e)) return 'Ended';
  if (e.status !== 'upcoming') return e.status.replace('-', ' ');
  return e.date === HS.nairobi() ? 'Today' : e.date === HS.nairobi(1) ? 'Tomorrow' : 'Upcoming';
}

function toast(msg) { var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600); }
function sheet(title, html) {
  var s = document.createElement('div'); s.className = 'sheet';
  s.innerHTML = '<div role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><h2>' + esc(title) + '</h2>' + html + '<p><button class="btn full" data-x>Close</button></p></div>';
  s.addEventListener('click', function (e) { if (e.target === s || e.target.closest('[data-x]')) s.remove(); });
  document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { s.remove(); document.removeEventListener('keydown', k); } });
  document.body.appendChild(s); $('[data-x]', s).focus(); return s;
}
function myBookings() { return store.get('mine', []); }
function remember(b, key) { var m = myBookings().filter(function (x) { return x.ref !== b.ref; }); var old = myBookings().filter(function (x) { return x.ref === b.ref; })[0] || {}; m.unshift({ ref: b.ref, key: key || old.key, eventId: b.eventId, status: b.status, ticket: b.ticketName, total: b.total }); store.set('mine', m.slice(0, 40)); }
function bookingsSheet() {
  var l = myBookings().filter(function (b) { return b.status === 'paid' || b.status === 'review'; });
  sheet('My tickets', l.length ? l.map(function (b) { return '<a class="item" href="success.html?ref=' + encodeURIComponent(b.ref) + '"><b>' + esc((eventById(b.eventId) || {}).name) + '</b><br><span class="meta">' + esc(b.ticket) + ', ' + kes(b.total) + '</span></a>'; }).join('') : '<p>Tickets you book on this device appear here.</p>');
}
window.topbar = function () { return '<header class="top"><a class="brand" href="index.html"><img src="assets/brand/logo-mark.png" alt="">HustleSasa</a><span class="sp"></span><a href="index.html">Home</a><a href="index.html#days">Events</a><button data-act="tickets">My tickets</button></header>'; };
document.addEventListener('click', function (e) { if (e.target.closest('[data-act]')) bookingsSheet(); });

/* API: real server when running, otherwise a clearly labelled preview with no money. */
var API = (function () {
  var mode = null;
  function detect() {
    if (mode) return Promise.resolve(mode);
    var off = location.protocol === 'file:';
    return (off ? Promise.reject() : fetch('api/health', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }))
      .then(function (h) { if (!h.ok) throw 0; return (mode = { server: true, demo: h.demo, mpesa: h.mpesa }); })
      .catch(function () { if (!CFG.allowPreview) throw new Error('Booking is temporarily unavailable. Please try again shortly.'); return (mode = { server: false, demo: true }); });
  }
  function call(path, opt, key) {
    return fetch('api/' + path, { method: opt ? 'POST' : 'GET', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-Booking-Key': key || '' }, body: opt ? JSON.stringify(opt) : undefined })
      .catch(function () { throw new Error('No connection. Check your internet and try again.'); })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Something went wrong.'); return j; }); });
  }
  var rnd = function (n) { var s = ''; while (s.length < n) s += 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[crypto.getRandomValues(new Uint8Array(1))[0] % 32]; return s; };
  var local = {
    all: function () { return store.get('preview', {}); },
    put: function (b) { var a = local.all(); a[b.ref] = b; store.set('preview', a); return b; },
    create: function (d) {
      var e = eventById(d.eventId), q = e && HS.bookable(e) && HS.quote(e, d.ticketId, d.qty);
      if (!q) throw new Error('Booking is closed for this option.');
      var dup = Object.values(local.all()).filter(function (b) { return b.idem === d.idem && b.phone === HS.phone(d.phone) && b.name === d.name && b.eventId === d.eventId && b.ticketId === d.ticketId && b.qty === q.qty; })[0];
      return dup || local.put({ ref: 'HS-' + rnd(8), key: 'preview', idem: d.idem, eventId: e.id, ticketId: q.ticket.id, ticketName: q.ticket.name, qty: q.qty, people: q.people, name: d.name, phone: HS.phone(d.phone), total: q.total, discount: q.discount, fee: q.fee, status: 'created', preview: true });
    }
  };
  function need(ref) { var b = local.all()[ref]; if (!b) throw new Error('Booking not found.'); return b; }
  return {
    detect: detect,
    create: function (d) { return detect().then(function (m) { return m.server ? call('bookings', d) : local.create(d); }); },
    get: function (ref, key) { return detect().then(function (m) { return m.server ? call('bookings/' + encodeURIComponent(ref), null, key) : need(ref); }); },
    pay: function (ref, key, code) { return detect().then(function (m) { if (m.server) return call('bookings/' + ref + '/pay', { code: code }, key); var b = need(ref); if (b.status !== 'paid') b.status = 'review'; b.receipt = code; b.ticketCode = 'PREVIEW-' + rnd(10); b.verifyUrl = 'PREVIEW ONLY ' + b.ticketCode; return local.put(b); }); },

  };
})();
