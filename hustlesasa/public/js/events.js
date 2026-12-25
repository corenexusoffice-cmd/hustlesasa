/* EVENT DATA - the only file you edit to add or change concerts.
   Read by the website AND by the server (which re-reads it on every request).
   price confirmed:false = a SAMPLE price (the poster did not show one). The live
   server refuses to charge real money for it until you set confirmed:true.
   null = not provided by the organiser. Never guess these. */
(function (g) {
  // [id, name, price KES, people covered, confirmed, description]
  function t(id, name, price, people, confirmed, desc, photo) {
    return { id: id, name: name, price: price, people: people, confirmed: confirmed, desc: desc,
      photo: photo || { single: 'p3', couple: 'couple', group5: 'p26' }[id], limit: 6, available: null };
  }
  function trio(single, known, group5Price, group5Known) {
    var couple = single * 2 - Math.min(200, Math.round(single * 0.2));   // couple discount rule
    return [
      t('single', 'Single Ticket', single, 1, known, 'Entry for one person.'),
      t('couple', 'Couple Ticket', couple, 2, false, 'Entry for two under one couple name.'),
      t('group5', 'Group of Five', group5Price || single * 5 - Math.round(single * 0.5), 5, !!group5Known, 'Entry for five under one squad name.')
    ];
  }
  function ev(o) {
    return Object.assign({
      tagline: '', description: '', genre: 'To be announced', category: 'Concert', status: 'upcoming', featured: false,
      doors: null, start: null, end: null, county: null, city: null, venue: null, address: null, landmark: null,
      lineup: [], organiser: { name: 'Not provided', verified: false }, phones: [], expect: [], notes: [],
      age: null, policy: null
    }, o);
  }

  var EVENTS = [
    ev({ id: 'lost-in-the-rave', name: 'Lost in the Rave', edition: 'Nairobi Christmas Edition', date: '2026-12-25', doors: '7:00 PM', start: '7:00 PM', featured: true,
      tagline: 'Christmas night, lights out, hands up.', genre: 'Amapiano / Rave',
      description: 'The Nairobi Christmas Edition of Lost in the Rave at Coachela Garden, Westlands. An Amapiano rave on Christmas night, doors from 7 PM. Half of every ticket comes back to you as bar credit.',
      venue: 'Coachela Garden', address: 'Kenrail Towers, Westlands', city: 'Nairobi', county: 'Nairobi', landmark: 'Kenrail Towers',
      organiser: { name: 'Family House FM', verified: false },
      tickets: [['single', 'Ravers Pass (single)', 900, 1], ['couple', 'Couple Pass', 1800, 2], ['group5', 'The Five Alive Pass (group of 5)', 4500, 5]].map(function (p) {
        var x = t(p[0], p[1], p[2], p[3], true, p[3] + (p[3] > 1 ? ' people' : ' person') + '. KSh ' + (p[2] / 2).toLocaleString('en-KE') + ' back as bar credit.'); x.redeem = p[2] / 2; return x; }) }),
    ev({ id: 'aduma-xmas', name: 'Aduma Xmas', date: '2026-12-25', start: '7:00 PM', end: 'Till late', featured: true,
      tagline: 'A Christmas night with the Aduma family.', description: 'Aduma Presents a Christmas Day session at The Alchemist.',
      venue: 'The Alchemist', address: 'Westlands', city: 'Nairobi', county: 'Nairobi',
      organiser: { name: 'Aduma Presents', verified: false },
      lineup: ['Jack Rooster', 'Hiribae', 'Mack Lean', 'Suraj', 'Njeri Wa Babaa', 'Afu', 'Onedown', 'Rody Joh (TZ)'].map(function (n) { return { name: n, role: 'Lineup' }; }),
      tickets: trio(1000, false) }),
    ev({ id: 'royal-christmas', name: 'Royal Christmas Platters', date: '2026-12-25', category: 'Dining', genre: 'Food & Christmas Day',
      tagline: 'Christmas lunch, the royal way.', description: 'Christmas Day platters at Royal Garden Hotel & Restaurant.',
      venue: 'Royal Garden Hotel & Restaurant', organiser: { name: 'Royal Garden Hotel & Restaurant', verified: false },
      expect: ['Mbuzi and kuku choma', 'Fries or sauteed potatoes, ugali, greens, kachumbari', 'Complimentary cocktails or mocktails'],
      tickets: [
        t('couple', 'Duo Platter', 4000, 2, true, '1/2 kg mbuzi choma, 1/4 kg kuku choma, sides and 2 cocktails or mocktails.', 'couple'),
        t('family', 'Family Platter', 7500, 4, false, '1 kg mbuzi choma, 1/2 kg kuku choma, sides and 4 cocktails or mocktails.', 'p18')] }),
    ev({ id: 'diani-colour', name: 'Diani Colour Festival', edition: '#SpreadTheLove', date: '2026-12-26', start: '11:00 AM', end: 'Till dawn', featured: true,
      tagline: 'Spread the love, wear the colour.', genre: 'Festival', category: 'Festival',
      description: 'A day-to-dawn colour festival with family games at Love Garden Diani. Free entry for children under 7.',
      venue: 'Love Garden Diani', address: 'Neptune Road, Mwisho wa Lami', city: 'Diani', county: 'Kwale', landmark: 'Opposite Kijani Cottages',
      organiser: { name: 'Alfha Events (co-host: Diani Trends)', verified: false },
      phones: ['+254 716 878 949', '+254 702 443 730', '+254 741 530 067 (directions)'],
      lineup: [{ name: 'Diamond Kimondio Kamaarufu', role: 'Guest artist' }, { name: 'DJ Misty', role: 'Guest DJ' }, { name: 'DJ Keith', role: 'Guest DJ (Nairobi)' }, { name: 'Britney Nandwa', role: 'Hostess' }],
      expect: ['Colour splash', 'Family games', 'Swimming competition', 'Face painting', 'Kids playground games'],
      notes: ['Free entry for children under 7.'],
      tickets: [
        t('parent', 'Parent', 400, 1, true, 'Entry for one parent.', 'p17'),
        t('kid', 'Kid', 300, 1, true, 'Entry for one child.', 'p25'),
        t('group3', 'Group of Three', 1000, 3, true, 'Entry for three under one group name.', 'p18'),
        t('couple', 'Couple Ticket', 750, 2, false, 'Entry for two under one couple name.'),
        t('group5', 'Group of Five', 1600, 5, false, 'Entry for five under one squad name.')] }),
    ev({ id: 'full-moon', name: 'Full Moon Beach Party', edition: 'Burudani Fest - Shorts & Bikini', date: '2026-12-26', genre: 'Beach Party', category: 'Beach Party',
      tagline: 'Shorts, bikinis and a full moon.', description: 'Burudani Fest presents a shorts and bikini full moon beach party.',
      notes: ['Dress theme: shorts and bikini.'], tickets: trio(800, true).map(function (x) { if (x.id === 'single') x.name = 'Early Bird'; return x; }) }),
    ev({ id: 'soundafrique-kilifi', name: 'Soundafrique Kilifi', date: '2026-12-26', genre: 'Afro', venue: 'The Terrace Art Space', city: 'Kilifi', county: 'Kilifi',
      tagline: 'Soundafrique lands in Kilifi.', description: 'Soundafrique at The Terrace Art Space, Kilifi.',
      tickets: trio(500, true).map(function (x) { if (x.id === 'single') x.name = 'Early Bird'; return x; }).concat([
        t('advance', 'Advance', 1000, 1, true, 'Advance entry for one.', 'p16'),
        t('gate', 'Gate', 1500, 1, true, 'At-the-gate rate for one.', 'p12')]) }),
    ev({ id: 'fvnky-ola', name: 'Fvnky Ola', date: '2026-12-26', start: '8:00 PM', end: 'Till late', venue: 'The Alchemist', address: 'Westlands', city: 'Nairobi', county: 'Nairobi',
      tagline: 'Westlands, after dark.', description: 'Hangaut x Ewaso x Sirocco Ent present Fvnky Ola at The Alchemist.',
      organiser: { name: 'Hangaut x Ewaso x Sirocco Ent', verified: false }, lineup: [{ name: 'Fvnky Ola', role: 'Headliner' }], tickets: trio(1000, false) }),
    ev({ id: 'diani-pool', name: 'Diani Pool Party', edition: 'Heatwave Edition', date: '2026-12-26', genre: 'Pool Party', category: 'Beach Party', city: 'Diani', county: 'Kwale',
      tagline: 'The heatwave edition.', description: 'Lituation Festival and Vibezone KE present the Diani Pool Party.',
      organiser: { name: 'Lituation Festival & Vibezone KE', verified: false }, tickets: trio(1000, false) }),
    ev({ id: 'sand-sound', name: 'Sand & Sound', date: '2026-12-27', start: 'Sunset', end: 'Sunrise', genre: 'Afrobeat / Amapiano', category: 'Beach Party', featured: true,
      tagline: 'From sunset to sunrise.', description: 'The ultimate beach music and lifestyle experience: Afrobeat, Amapiano and more.',
      tickets: trio(1500, false) })
  ];
  if (typeof module !== 'undefined') module.exports = EVENTS; else g.HS_EVENTS = EVENTS;
})(this);
