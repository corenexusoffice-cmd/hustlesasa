(function () {
  var ref = new URLSearchParams(location.search).get('ref'), app = $('#app');
  var mine = myBookings().filter(function (b) { return b.ref === ref; })[0];
  function no(msg, link) { app.innerHTML = topbar() + '<div class="flow" style="text-align:center"><h1>No ticket to show</h1><p class="read">' + esc(msg) + '</p><a class="btn pri" href="' + (link || 'index.html') + '">' + (link ? 'Go to payment' : 'Back to events') + '</a></div>'; }
  if (!mine) return no('Open this page from the phone you booked on.');
  API.get(ref, mine.key).then(function (b) {
    var ev = eventById(b.eventId);
    if (['paid', 'review'].indexOf(b.status) < 0 || !ev) return no(b.status === 'void' ? 'This ticket was cancelled.' : 'Payment has not been confirmed for this booking.', b.status === 'void' ? null : 'booking.html?event=' + b.eventId + '&ref=' + b.ref + '#pay');
    remember(b, mine.key);
    var t = ev.tickets.filter(function (x) { return x.id === b.ticketId; })[0] || {};
    var shot = photo(t.photo || 'p26');
    app.innerHTML = '<section class="win"><img class="shot" src="' + shot + '" alt=""><div class="txt"><div class="tickwrap"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="38"/><path d="M23 41l12 12 23-25"/></svg></div>' +
      '<h1>Your ticket is here</h1><div class="ev-title">' + esc(ev.name) + '</div><p>' + fmtDate(ev.date) + ' &middot; ' + esc(ev.venue || 'Venue details pending') + '<br><b>' + esc(b.ticketName) + '</b> &middot; admits ' + b.people +
      '<br>' + (b.status === 'paid' ? 'Payment confirmed. See you there.' : 'We are checking your M-Pesa code. The gate accepts this ticket once it is confirmed. Reopen it under My tickets for the confirmed copy.') + '</p>' +
      '<a class="btn pri" href="#tk" id="view">View ticket &darr;</a></div></section>' +
      '<section class="ticket-zone" id="tk"><div id="img"><div class="spin"></div></div>' +
      '<p><button class="btn pri full" id="dl" disabled>Download ticket (PDF)</button></p>' +
      '<p><a class="btn white full" href="index.html">Back to events</a></p></section>';

    $('#view').onclick = function (e) { e.preventDefault(); $('#tk').scrollIntoView(); };

    Ticket.draw(b, ev).then(function (c) {
      var img = new Image(); img.className = 'ticket-img'; img.alt = 'Your ticket ' + b.ticketCode; img.src = c.toDataURL('image/png');
      $('#img').replaceChildren(img);
      var blob = Ticket.pdf(c), name = 'HustleSasa-' + b.ref + '.pdf';
      $('#dl').disabled = false;
      $('#dl').onclick = function () {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        this.textContent = 'Downloaded';
      };
    });
  }).catch(function (e) { no(e.message); });
})();