/* Gate staff: opened by scanning a ticket QR. */
(function () {
  var t = new URLSearchParams(location.search).get('t'), app = $('#app');
  function show(j, err) {
    var good = j && j.valid;
    app.innerHTML = topbar() + '<div class="flow" style="text-align:center">' + (good ? '<div class="tickwrap"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="38"/><path d="M23 41l12 12 23-25"/></svg></div><h1>Valid ticket</h1>' : '<div class="cross">&times;</div><h1>' + (j && j.admittedAt ? 'Already used' : j && j.status === 'review' ? 'Payment not confirmed' : 'Not valid') + '</h1>') +
      (j && j.ref ? '<div class="panel" style="margin-top:14px"><h2 class="ev-title">' + esc(j.event) + '</h2><p><b>' + esc(j.name) + '</b><br>' + esc(j.ticket) + ' &middot; admits ' + j.people + (j.credit ? '<br><b>Bar credit ' + kes(j.credit) + '</b>' : '') + '<br>' + esc(j.ref) + (j.demo ? '<br><span class="tag warn">Demo ticket - do not admit</span>' : '') + '</p></div>' : '') +
      '<p class="err">' + esc(err || '') + '</p>' + (good ? '<label for="pin">Gate PIN</label><input class="field" id="pin" type="password"><p><button class="btn pri full" id="adm">Admit ' + j.people + '</button></p>' : '') + '</div>';
    if (good) $('#adm').onclick = function () {
      fetch('api/verify/admit', { method: 'POST', body: JSON.stringify({ t: t, gateKey: $('#pin').value }) }).then(function (r) { return r.json(); }).then(function (r) {
        if (r.error) return show(j, r.error);
        j.admittedAt = r.admittedAt; j.valid = false; show(j, 'Admitted now. This ticket cannot be used again.');
      });
    };
  }
  if (!t) return show(null, 'Scan a ticket QR code to check it.');
  fetch('api/verify?t=' + encodeURIComponent(t), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { show(j, j.error); }).catch(function () { show(null, 'The ticket server is not reachable.'); });
})();
