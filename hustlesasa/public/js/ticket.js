/* Draws the ticket once on a canvas: the on-screen ticket, PNG and PDF are identical. */
var Ticket = (function () {
  var INL = window.HS_INLINE;
  function load(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function draw(b, ev) {
    var UI = getComputedStyle(document.documentElement).getPropertyValue('--font-ui'), EVF = getComputedStyle(document.documentElement).getPropertyValue('--font-event');
    var fonts = document.fonts ? Promise.race([Promise.all([document.fonts.load('700 60px "Cossette Titre"'), document.fonts.load('400 30px "Cossette Titre"'), document.fonts.load('700 60px "Epetri TITE"')]).catch(function () {}), new Promise(function (r) { setTimeout(r, 2500); })]) : Promise.resolve();
    return Promise.all([load(INL[ev.id]), load(INL.mark), load(INL.wordmark), fonts]).then(function (a) {
      var c = document.createElement('canvas'); c.width = 1080; c.height = 1920; var x = c.getContext('2d');
      function text(s, px, y, size, color, o) {
        o = o || {}; var fam = o.f || UI, w = o.w || 700, max = o.max || 940; x.fillStyle = color; x.textAlign = o.a || 'left';
        do { x.font = w + ' ' + size + 'px ' + fam; size -= 2; } while (x.measureText(s).width > max && size > 18);
        x.fillText(s, px, y);
      }
      function rr(px, y, w, h, r) { x.beginPath(); x.moveTo(px + r, y); x.arcTo(px + w, y, px + w, y + h, r); x.arcTo(px + w, y + h, px, y + h, r); x.arcTo(px, y + h, px, y, r); x.arcTo(px, y, px + w, y, r); x.closePath(); }
      x.fillStyle = '#1d0f45'; x.fillRect(0, 0, 1080, 1920);
      if (a[0]) {
        var s = Math.max(1080 / a[0].width, 700 / a[0].height);
        x.save(); x.beginPath(); x.rect(0, 0, 1080, 700); x.clip(); x.filter = 'blur(30px) brightness(.5)'; x.drawImage(a[0], (1080 - a[0].width * s) / 2, (700 - a[0].height * s) / 2, a[0].width * s, a[0].height * s); x.filter = 'none';
        var k = Math.min(760 / a[0].width, 640 / a[0].height); x.drawImage(a[0], (1080 - a[0].width * k) / 2, 30, a[0].width * k, a[0].height * k); x.restore();
      }
      var g = x.createLinearGradient(0, 560, 0, 700); g.addColorStop(0, 'rgba(29,15,69,0)'); g.addColorStop(1, '#1d0f45'); x.fillStyle = g; x.fillRect(0, 560, 1080, 141);
      if (a[1]) x.drawImage(a[1], 40, 30, 120, 120 * a[1].height / a[1].width);
      text(ev.name.toUpperCase(), 540, 765, 92, '#fff', { a: 'center', f: EVF });
      text(fmtDate(ev.date) + (ev.start ? '  •  ' + ev.start : ''), 540, 822, 36, '#ffd23f', { a: 'center' });
      text([ev.venue || 'Venue details pending', ev.city].filter(Boolean).join(', '), 540, 870, 34, '#c3bfd6', { a: 'center', w: 400 });
      function cell(label, val, px, y, max) { text(label.toUpperCase(), px, y, 24, '#59c3b5', { max: max }); text(val, px, y + 48, 42, '#fff', { max: max }); }
      var pk = ev.tickets.filter(function (q) { return q.id === b.ticketId; })[0] || {};
      cell('Booking name', b.name, 70, 950, pk.redeem ? 520 : 940); if (pk.redeem) cell('Bar credit', kes(pk.redeem * b.qty), 640, 950, 370);
      cell('Package', b.ticketName + (b.qty > 1 ? ' × ' + b.qty : ''), 70, 1060, 520); cell('Admission', b.people + (b.people > 1 ? ' People' : ' Person'), 640, 1060, 370);
      cell('Booking reference', b.ref, 70, 1170, 520); cell('Payment', (b.status === 'paid' ? 'PAID' : 'CHECKING') + '  ' + kes(b.total), 640, 1170, 370);
      x.setLineDash([14, 14]); x.strokeStyle = '#8b12ff'; x.lineWidth = 4; x.beginPath(); x.moveTo(40, 1270); x.lineTo(1040, 1270); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#000'; [0, 1080].forEach(function (px) { x.beginPath(); x.arc(px, 1270, 34, 0, 7); x.fill(); });
      var m = qrMatrix(b.verifyUrl), size = 420, n = m.length, u = Math.floor(size / (n + 8)), box = u * (n + 8), qx = (1080 - box) / 2, qy = 1305;
      x.fillStyle = '#fff'; rr(qx, qy, box, box, 24); x.fill(); x.fillStyle = '#000';
      for (var r = 0; r < n; r++) for (var col = 0; col < n; col++) if (m[r][col]) x.fillRect(qx + (col + 4) * u, qy + (r + 4) * u, u, u);
      text(b.ticketCode, 540, qy + box + 50, 34, '#fff', { a: 'center' });
      text('Show this QR code at the gate. Valid for one entry of the people listed.', 540, qy + box + 96, 28, '#c3bfd6', { a: 'center', w: 400 });
      if (a[2]) x.drawImage(a[2], 440, 1870 - 200 * a[2].height / a[2].width, 200, 200 * a[2].height / a[2].width);
      return c;
    });
  }
  /* minimal single-page PDF (A4) holding the ticket as a JPEG */
  function pdf(canvas) {
    var bin = atob(canvas.toDataURL('image/jpeg', .93).split(',')[1]), parts = [], len = 0, off = [];
    function add(s) { var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; parts.push(u); len += u.length; }
    function obj(n, s) { off[n] = len; add(n + ' 0 obj\n' + s + '\nendobj\n'); }
    var H = 802, W = H * canvas.width / canvas.height, content = 'q ' + W.toFixed(2) + ' 0 0 ' + H + ' ' + ((595 - W) / 2).toFixed(2) + ' 20 cm /I Do Q';
    add('%PDF-1.4\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /I 4 0 R >> >> /Contents 5 0 R >>');
    obj(4, '<< /Type /XObject /Subtype /Image /Width ' + canvas.width + ' /Height ' + canvas.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + bin.length + ' >>\nstream\n' + bin + '\nendstream');
    obj(5, '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
    var xref = len; add('xref\n0 6\n0000000000 65535 f \n' + [1, 2, 3, 4, 5].map(function (i) { return ('000000000' + off[i]).slice(-10) + ' 00000 n \n'; }).join('') + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }
  return { draw: draw, pdf: pdf };
})();