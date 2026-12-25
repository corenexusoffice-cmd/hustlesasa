# HustleSasa - concert discovery and ticket booking

## Look at it now (no setup)
Right-click the zip, choose **Extract All**, then double-click `OPEN HUSTLESASA.html`.
On Windows with Node installed, `START SERVER (Windows).bat` runs the real server. This is **Preview mode**: the whole journey works,
no money moves, and tickets are stamped "PREVIEW - NOT VALID".

## Run the real system
1. Install Node 18 or newer (nodejs.org).
2. Copy `.env.example` to `.env`.
3. In this folder run `node server.js`, then open http://localhost:3000
To try it from your phone on the same Wi-Fi, open http://YOUR-COMPUTER-IP:3000

## Payments
Customers pay KCB Paybill 522522, account 1338950924, and enter their M-Pesa code. Set ADMIN_KEY and GATE_KEY in `.env`, open `/admin.html`, and confirm each code against the KCB statement. Unconfirmed tickets are refused at the gate. Prices marked `confirmed: false` in events.js cannot be sold.

## Editing events
Everything is in `public/js/events.js`. Copy an event, change the text, and put its poster at
`public/assets/posters/<id>.jpg`. For the ticket PDF to show the poster, also add it to
`public/js/assets-inline.js` under the same id (the ticket still works without it).
Event dates use Nairobi time. An event can be booked until the end of its date.

## Door and admin
- Gate: scan the ticket QR with any phone camera, enter GATE_KEY, press Admit. Each ticket works once.
- Sales list:   curl -H "x-admin-key: KEY" https://your-domain/api/admin/bookings
- Cancel ticket: curl -X POST -H "x-admin-key: KEY" -d '{"ref":"HS-XXXXXXXX"}' https://your-domain/api/admin/cancel

## Fonts
Cossette Titre loads from Google Fonts. Epetri TITE is paid: see `public/assets/fonts/README.txt`.
Manufacturing Consent is reserved and unused.

## Not built yet
Email/WhatsApp automatic sending (customers use Share or Download), card payments,
an organiser dashboard, and premium membership.

## Before publishing
Make sure you are authorised to trade under the HustleSasa name and have permission to use
the posters and the photos of people.
QR code library: (c) Kazuhiko Arase, MIT licence.
