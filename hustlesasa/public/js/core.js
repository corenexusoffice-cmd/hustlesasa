/* Rules shared by the browser and the server, so prices and dates can never disagree. */
(function (g) {
  var SERVICE_FEE = 0; // KES per booking. Shown to the customer before payment.
  function nairobi(offsetDays) {
    var d = new Date(Date.now() + (offsetDays || 0) * 864e5);
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  }
  function isPast(ev) { return ev.date < nairobi(); }
  function bookable(ev) { return !isPast(ev) && ['upcoming', 'ongoing'].indexOf(ev.status) > -1; }
  function phone(v) {
    var s = String(v || '').replace(/[\s\-()]/g, '');
    var m = /^(?:\+?254|0)?([17]\d{8})$/.exec(s);
    return m ? '254' + m[1] : null;
  }
  function cleanName(v) { return String(v || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim(); }
  function quote(ev, ticketId, qty) {
    var tk = ev && ev.tickets.filter(function (x) { return x.id === ticketId; })[0];
    qty = Math.floor(Number(qty));
    if (!tk || !(qty >= 1 && qty <= tk.limit)) return null;
    var one = ev.tickets.filter(function (x) { return x.people === 1 && ['single', 'parent'].indexOf(x.id) > -1; })[0];
    var standard = one && tk.people > 1 ? one.price * tk.people : tk.price;
    var subtotal = tk.price * qty;
    return { ticket: tk, qty: qty, people: tk.people * qty, unit: tk.price, standard: standard * qty,
      discount: Math.max(0, (standard - tk.price) * qty), subtotal: subtotal, fee: SERVICE_FEE, total: subtotal + SERVICE_FEE };
  }
  var api = { nairobi: nairobi, isPast: isPast, bookable: bookable, phone: phone, cleanName: cleanName, quote: quote };
  if (typeof module !== 'undefined') module.exports = api; else g.HS = api;
})(this);
