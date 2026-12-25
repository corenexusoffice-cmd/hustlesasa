(function () {
  var params = new URLSearchParams(location.search), ev = eventById(params.get('event')), app = $('#app');
  if (!ev) {
    app.innerHTML = topbar() + '<div class="flow"><h1>Event not found</h1><p><a class="btn pri" href="index.html#events">See all events</a></p></div>';
    return;
  }
  document.title = ev.name + ' - HustleSasa';
  var open = HS.bookable(ev), dk = 'draft.' + ev.id;
  var d = store.get(dk, null) || {
    ticketId: null,
    qty: 1,
    names: {},
    phone: store.get('who', {}).phone || '',
    email: store.get('who', {}).email || '',
    idem: String(Date.now()) + Math.random().toString(36).slice(2)
  };
  if (!ev.tickets.some(function (t) { return t.id === d.ticketId; })) d.ticketId = null;
  var pass = params.get('pass');
  if (pass && ev.tickets.some(function (t) { return t.id === pass; })) {
    d.ticketId = pass;
    d.qty = 1;
    d.ref = null;
  }
  var booking = null, key = '';
  var ref = params.get('ref') || d.ref;

  function keep() { store.set(dk, d); }
  function q() { return d.ticketId && HS.quote(ev, d.ticketId, d.qty); }
  function na(v, alt) { return v ? esc(v) : '<span class="meta">' + (alt || 'Not provided') + '</span>'; }

  function labelFor(t) {
    if (!t || t.people === 1) return ['Full name', ''];
    if (t.id === 'couple') return ['Couple name', ''];
    return ['Group name', ''];
  }

  function go(h) { if (location.hash === h) render(); else location.hash = h; }

  function summaryLines(x) {
    return '<dl class="lines">' + x.map(function (l) {
      return '<div' + (l[2] ? ' class="total"' : '') + '><dt>' + l[0] + '</dt><dd>' + l[1] + '</dd></div>';
    }).join('') + '</dl>';
  }

  function money(x) {
    var l = [['Subtotal', kes(x.subtotal)]];
    if (x.discount) l.push(['You save', '&minus; ' + kes(x.discount)]);
    if (x.ticket.redeem) l.push(['Bar credit you get back', kes(x.ticket.redeem * x.qty)]);
    l.push(['Service fee', kes(x.fee)], ['Total', '<span class="pop">' + kes(x.total) + '</span>', 1]);
    return l;
  }

  function ctx() {
    return '<div class="ctx"><img src="' + poster(ev) + '" alt=""><h3>' + esc(ev.name) + '<br>' +
      fmtDate(ev.date, { day: 'numeric', month: 'long' }) + '</h3></div>';
  }

  function steps(n) {
    return '<div class="steps" aria-label="Step ' + n + ' of 4">' +
      [1, 2, 3, 4].map(function (i) { return '<span class="' + (i <= n ? 'on' : '') + '"></span>'; }).join('') +
      '</div>';
  }

  /* ---------- event page + package selection ---------- */
  function eventView() {
    var place = [ev.venue, ev.address, ev.city].filter(Boolean).join(', ');
    var mapQ = ev.venue ? encodeURIComponent(place + ', Kenya') : null;
    app.innerHTML = topbar() + '<div class="cols"><div>' +
      '<div class="art cover"><img class="back" src="' + poster(ev) + '" alt=""><img class="front" src="' + poster(ev) + '" alt="' + esc(ev.name) + ' poster"></div>' +
      '<h1>' + esc(ev.name) + '</h1>' +
      '<p class="when">' + fmtDate(ev.date) + (ev.start ? ', ' + esc(ev.start) : '') + '</p>' +
      '<p>' + na(place, 'Venue to be announced') + '</p>' +
      '<p>' + esc(ev.description) + '</p>' +
      (ev.lineup.length ? '<h3>Lineup</h3><p>' + ev.lineup.map(function (x) { return esc(x.name); }).join(', ') + '</p>' : '') +
      (ev.expect.length ? '<h3>What you get</h3><p>' + ev.expect.map(esc).join(', ') + '</p>' : '') +
      (mapQ ? '<iframe class="map" loading="lazy" title="Venue map" src="https://maps.google.com/maps?q=' + mapQ + '&output=embed"></iframe>' : '') +
      '<p class="meta">' + ev.notes.map(esc).join(' ') + '</p>' +
      '</div><aside class="panel" id="tickets"></aside></div>';
    ticketPanel();
  }

  function ticketPanel() {
    var el = $('#tickets');
    if (!open) {
      el.innerHTML = '<h2>Booking closed</h2><p class="read">This event ' +
        (HS.isPast(ev) ? 'date has passed.' : 'is ' + esc(ev.status) + '.') +
        '</p><a class="btn pri full" href="index.html#events">Find another event</a>';
      return;
    }
    el.innerHTML = '<h2 style="margin-bottom:12px">Choose your ticket</h2>' +
      '<div id="pks" role="radiogroup" aria-label="Ticket package">' +
      ev.tickets.map(function (t) {
        var x = HS.quote(ev, t.id, 1);
        return '<button class="pk" role="radio" data-id="' + t.id + '"><span><b>' + esc(t.name) +
          '</b><small>' + esc(t.desc) + '</small></span><span class="amt">' +
          (x.discount ? '<s>' + kes(x.standard) + '</s>' : '') + kes(t.price) +
          (t.confirmed ? '' : '<small class="tag">Sample price</small>') + '</span></button>';
      }).join('') + '</div><div id="pick"></div>';

    $('#pks').onclick = function (e) {
      var b = e.target.closest('.pk');
      if (!b) return;
      if (d.ticketId !== b.dataset.id) {
        d.ticketId = b.dataset.id;
        d.qty = 1;
        d.ref = null;
        keep();
      }
      picked();
    };
    picked();
  }

  function picked() {
    $$('.pk').forEach(function (b) {
      var on = b.dataset.id === d.ticketId;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on);
    });
    var x = q(), el = $('#pick');
    if (!x) {
      el.innerHTML = '<p class="meta">Select a package to continue.</p><button class="btn pri full" disabled>Continue</button>';
      return;
    }
    el.innerHTML = '<div class="qty"><b>Quantity</b><span class="row" style="align-items:center">' +
      '<button data-d="-1" aria-label="Fewer">&minus;</button><b>' + d.qty + '</b>' +
      '<button data-d="1" aria-label="More">+</button></span></div>' +
      '<p class="meta">Covers ' + x.people + (x.people > 1 ? ' people' : ' person') + '</p>' +
      summaryLines(money(x)) +
      '<button class="btn pri full" id="cont">Continue &rsaquo;</button>';

    el.onclick = function (e) {
      var b = e.target.closest('[data-d]');
      if (b) {
        d.qty = Math.max(1, Math.min(x.ticket.limit, d.qty + +b.dataset.d));
        d.ref = null;
        keep();
        picked();
      }
      if (e.target.closest('#cont')) go('#details');
    };
  }

  /* ---------- details ---------- */
  function detailsView() {
    var x = q(), l = labelFor(x.ticket);
    app.innerHTML = topbar() + '<div class="flow">' + steps(2) + ctx() + '<h1>Your details</h1><form id="f" novalidate>' +
      '<label for="name">' + l[0] + '</label><input class="field" id="name" maxlength="40" autocomplete="' +
      (x.ticket.people === 1 ? 'name' : 'off') + '" placeholder="" value="' +
      esc(d.names[x.ticket.id] || '') + '"><div class="err" id="e-name" role="alert"></div>' +
      '<label for="phone">Your M-Pesa phone number</label><input class="field" id="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="" value="' +
      esc(d.phone) + '"><div class="err" id="e-phone" role="alert"></div>' +
      '<label for="email">Email <span class="meta">(optional)</span></label><input class="field" id="email" type="email" autocomplete="email" value="' +
      esc(d.email) + '"><div class="err" id="e-email" role="alert"></div>' +
      summaryLines(money(x)) +
      '<p class="row"><button type="button" class="btn" id="back">&lsaquo; Back</button><button class="btn pri" style="flex:1">Review booking &rsaquo;</button></p></form></div>';

    var f = $('#f');
    f.oninput = function (e) {
      d.names[x.ticket.id] = $('#name').value;
      d.phone = $('#phone').value;
      d.email = $('#email').value;
      d.ref = null;
      keep();
      e.target.classList.remove('bad');
      $('#e-' + e.target.id).textContent = '';
    };
    $('#back').onclick = function () { go('#tickets'); };
    f.onsubmit = function (e) {
      e.preventDefault();
      var bad = valid(x);
      if (bad.length) {
        bad.forEach(function (b) {
          var i = $('#' + b[0]);
          i.classList.remove('bad');
          void i.offsetWidth;
          i.classList.add('bad');
          $('#e-' + b[0]).textContent = b[1];
        });
        $('#' + bad[0][0]).focus();
        return;
      }
      store.set('who', { phone: d.phone, email: d.email });
      go('#summary');
    };
  }

  function valid(x) {
    var bad = [];
    if (HS.cleanName(d.names[x.ticket.id]).length < 2) bad.push(['name', 'Enter the ' + labelFor(x.ticket)[0].toLowerCase() + ' (at least 2 characters).']);
    if (!HS.phone(d.phone)) bad.push(['phone', 'Enter a Kenyan number like 0712 345 678 or 0112 345 678.']);
    if (d.email && !/^\S+@\S+\.\S+$/.test(d.email)) bad.push(['email', 'That email address does not look right.']);
    return bad;
  }

  /* ---------- summary ---------- */
  function summaryView() {
    var x = q();
    app.innerHTML = topbar() + '<div class="flow">' + steps(3) + ctx() + '<h1>Check your booking</h1>' +
      '<div class="panel" style="margin-top:14px">' + summaryLines([
        ['Concert', esc(ev.name)],
        ['Date', fmtDate(ev.date)],
        ['Venue', na(ev.venue, 'Venue details pending')],
        ['Package', esc(x.ticket.name) + ' &times; ' + x.qty],
        [labelFor(x.ticket)[0], esc(HS.cleanName(d.names[x.ticket.id]))],
        ['Phone', '+' + HS.phone(d.phone)],
        ['People covered', x.people],
        ['Payment method', 'KCB Paybill']
      ].concat(money(x))) +
      '</div><div class="err" id="e-s" role="alert"></div>' +
      '<p class="row"><button class="btn" id="edit">&lsaquo; Back to edit</button><button class="btn pri" style="flex:1" id="topay">Continue to payment &rsaquo;</button></p></div>';

    $('#edit').onclick = function () { go('#details'); };
    $('#topay').onclick = function () {
      var b = this;
      b.disabled = true;
      b.textContent = 'Preparing…';
      API.create({
        eventId: ev.id,
        ticketId: x.ticket.id,
        qty: x.qty,
        name: HS.cleanName(d.names[x.ticket.id]),
        phone: d.phone,
        email: d.email,
        idem: d.idem
      })
        .then(function (r) {
          booking = r;
          key = r.key || keyFor(r.ref);
          d.ref = r.ref;
          keep();
          remember(r, key);
          go('#pay');
        })
        .catch(function (err) {
          b.disabled = false;
          b.textContent = 'Continue to payment ›';
          $('#e-s').textContent = err.message;
        });
    };
  }

  function keyFor(r) {
    var m = myBookings().filter(function (b) { return b.ref === r; })[0];
    return m ? m.key : '';
  }

  /* ---------- payment: KCB Paybill ---------- */
  function fallbackCopy(t) {
    var a = document.createElement('textarea');
    a.value = t;
    a.style.position = 'fixed';
    a.style.opacity = '0';
    document.body.appendChild(a);
    a.select();
    try {
      document.execCommand('copy');
      toast('Copied');
    } catch (e) {
      toast('Copy failed');
    }
    a.remove();
  }

  function payView() {
    if (booking.status === 'paid' || booking.status === 'review') {
      d.ref = null;
      d.idem = String(Date.now());
      keep();
      remember(booking, key);
      location.href = 'success.html?ref=' + encodeURIComponent(booking.ref);
      return;
    }

    function line(l, v, raw) {
      return '<div><span>' + l + '<br><b>' + v + '</b></span><button type="button" data-c="' + raw + '">Copy</button></div>';
    }

    app.innerHTML = topbar() + '<div class="flow">' + steps(4) + ctx() +
      '<h1>Pay ' + kes(booking.total) + '</h1>' +
      '<p>On your phone open M-Pesa, choose Lipa na M-Pesa, then Pay Bill.</p>' +
      '<div class="pay">' +
      line('KCB Paybill number', '522522', '522522') +
      line('Account number', '1338950924', '1338950924') +
      line('Amount', kes(booking.total), booking.total) +
      '</div>' +
      '<form id="pf" novalidate>' +
      '<label for="code">M-Pesa confirmation code from your SMS</label>' +
      '<input class="field" id="code" maxlength="10" autocomplete="off" autocapitalize="characters" placeholder="10 letters and numbers">' +
      '<div class="err" id="e-p" role="alert"></div>' +
      '<button class="btn pri full">Get my ticket</button>' +
      '</form></div>';

    $('.pay').onclick = function (e) {
      var c = e.target.closest('[data-c]');
      if (!c) return;
      var t = c.dataset.c;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(
          function () { toast('Copied'); },
          function () { fallbackCopy(t); }
        );
      } else {
        fallbackCopy(t);
      }
    };

    $('#pf').onsubmit = function (e) {
      e.preventDefault();
      var code = $('#code').value.trim().toUpperCase(), btn = $('#pf button');
      if (!/^[A-Z0-9]{10}$/.test(code)) {
        $('#e-p').textContent = 'Enter the 10-character code from your M-Pesa message.';
        return;
      }
      btn.disabled = true;
      API.pay(booking.ref, key, code)
        .then(function (r) {
          booking = r;
          remember(r, key);
          payView();
        })
        .catch(function (x) {
          btn.disabled = false;
          $('#e-p').textContent = x.message;
        });
    };
  }

  /* ---------- router ---------- */
  function render() {
    var h = location.hash, x = q();
    if (!open && h !== '#pay') h = '';
    if ((h === '#details' || h === '#summary') && !x) h = '#tickets';
    if (h === '#summary' && valid(x).length) h = '#details';
    document.body.classList.toggle('flowing', h === '#details' || h === '#summary' || h === '#pay');

    if (h === '#pay') {
      var r = (booking && booking.ref) || ref;
      if (!r) return go('#tickets');
      key = keyFor(r);
      return API.get(r, key)
        .then(function (b) {
          booking = b;
          if (location.hash === '#pay') {
            payView();
            scrollTo(0, 0);
          }
        })
        .catch(function (e) {
          d.ref = null;
          ref = null;
          keep();
          toast(e.message);
          go('#tickets');
        });
    }

    if (h === '#details') {
      detailsView();
      scrollTo(0, 0);
    } else if (h === '#summary') {
      summaryView();
      scrollTo(0, 0);
    } else {
      eventView();
      if (h === '#tickets') setTimeout(function () { $('#tickets').scrollIntoView(); }, 60);
      else scrollTo(0, 0);
    }
  }

  addEventListener('hashchange', render);
  render();
})();