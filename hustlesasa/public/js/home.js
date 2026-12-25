(function () {
  var live = liveEvents();
  function scene(img, inner) { return '<section class="scene"><div class="txt">' + inner + '</div><div class="shot"><img src="' + photo(img) + '" alt=""></div></section>'; }
  function href(e) { return 'booking.html?event=' + e.id; }
  function day(e) { return fmtDate(e.date, { weekday: 'long', day: 'numeric', month: 'long' }); }
  var rave = live.filter(function (e) { return e.id === 'lost-in-the-rave'; })[0], main = rave || live[0];
  var today = HS.nairobi(), tom = HS.nairobi(1);
  var DAYS = [['Today', function (e) { return e.date === today; }], ['Tomorrow', function (e) { return e.date === tom; }], ['Other days', function (e) { return e.date > tom; }]];
  var buy = main ? href(main) + '#tickets' : '#days';
  var hero = !main ? '' : '<section class="hero"><img class="back" src="' + poster(main) + '" alt=""><div class="txt"><p class="when">' + (main.date === today ? 'Tonight, ' : '') + day(main) + '</p><h1>' + esc(main.name) + (rave ? ' <span>NBO</span>' : '') + '</h1><p class="lead">' + (rave ? 'Amapiano all night. Nairobi Christmas Edition at Coachela Garden, Kenrail Towers, Westlands. Doors open 7 PM.' : esc(main.tagline)) + '</p><p class="price">' + (rave ? 'Christmas offer: KSh 900, was KSh 1,000' : 'From ' + kes(fromPrice(main))) + '</p><p class="row"><a class="btn pri" href="' + buy + '">Buy your ticket</a><a class="btn" href="#days">Choose a day</a></p><p id="cd" class="cd"></p></div><a class="front" href="' + buy + '"><img src="' + poster(main) + '" alt="' + esc(main.name) + ' poster"></a></section>';
  var picker = '<section class="days" id="days"><h2>Which day are you coming?</h2><div class="tabs">' + DAYS.map(function (d, i) { return '<button class="btn" data-day="' + i + '" aria-pressed="false">' + d[0] + ' (' + live.filter(d[1]).length + ')</button>'; }).join('') + '</div><div id="list" class="mini" aria-live="polite"></div></section>';
  var story = !rave ? '' : '<div class="story">' +
    scene('p3', '<h2>The sound is Amapiano</h2><p>Log drums, neon and a floor that does not sit down.</p><a class="btn pri" href="' + buy + '">Buy your ticket</a>') +
    scene('p23', '<h2>Christmas night, hands up</h2><p>Spend the 25th with the whole rave, from 7 PM in Westlands.</p><a class="btn pri" href="' + buy + '">Buy your ticket</a>') +
    scene('p18', '<h2>Bring your squad</h2><p>The Five Alive Pass gets five of you in under one group name.</p><a class="btn pri" href="' + href(rave) + '&pass=group5#tickets">Buy for five</a>') +
    scene('p22', '<h2>Half comes back at the bar</h2><p>Pay KSh 900 and get KSh 450 bar credit. Every pass gives back 50%.</p><a class="btn pri" href="#passes">See the passes</a>') +
    '</div><section class="passes" id="passes"><h2>Pick your pass</h2><div>' + rave.tickets.map(function (t) { return '<a href="' + href(rave) + '&pass=' + t.id + '#tickets"><h3>' + esc(t.name) + '</h3><b>' + kes(t.price) + '</b><span>Admits ' + t.people + '<br>Bar credit ' + kes(t.redeem) + '<br>Non-redeemable ' + kes(t.price - t.redeem) + '</span><i class="btn pri">Buy this pass</i></a>'; }).join('') + '</div><p class="meta">Photos show the vibe and are not from this event.</p></section>';
  $('#app').innerHTML = topbar() + hero + picker + story + '<footer class="site-foot">HustleSasa. Event tickets in Kenya.</footer>';
  function show(n) {
    var l = live.filter(DAYS[n][1]);
    $$('[data-day]').forEach(function (b, i) { b.classList.toggle('pri', i === n); b.setAttribute('aria-pressed', i === n); });
    $('#list').innerHTML = l.length ? l.map(function (e) { return '<a href="' + href(e) + '#tickets"><img loading="lazy" src="' + poster(e) + '" alt="' + esc(e.name) + ' poster"><b>' + esc(e.name) + '</b><span>' + day(e) + '<br>From ' + kes(fromPrice(e)) + '</span></a>'; }).join('') : '<p>Nothing on this day. Try another one.</p>';
  }
  $('.days').addEventListener('click', function (e) { var b = e.target.closest('[data-day]'); if (b) show(+b.dataset.day); });
  show(Math.max(0, DAYS.findIndex(function (d) { return live.some(d[1]); })));
  function tick() {
    var el = $('#cd'); if (!el) return;
    var s = Math.floor((startsAt(main) - Date.now()) / 1000);
    el.innerHTML = s <= 0 ? '<b>Happening now</b>' : [[s / 86400 | 0, 'days'], [s / 3600 % 24 | 0, 'hours'], [s / 60 % 60 | 0, 'min'], [s % 60, 'sec']].map(function (x) { return '<span><b>' + x[0] + '</b>' + x[1] + '</span>'; }).join('');
  }
  tick(); setInterval(tick, 1000);
  if (location.hash) { var at = $(location.hash); if (at) at.scrollIntoView(); }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var stories = $$('.story'), busy;
  function zoom() {
    busy = false;
    stories.forEach(function (story) {
      var top = story.getBoundingClientRect().top + scrollY;
      $$('.scene', story).forEach(function (s, i) {
        var p = Math.max(-1, Math.min(1, (scrollY - top) / s.offsetHeight - i));
        s.style.setProperty('--z', (1.04 + (p + 1) * .12).toFixed(3));
        if (s.getBoundingClientRect().top < innerHeight * .5) s.firstChild.classList.add('in-view');
      });
    });
  }
  addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(zoom); } }, { passive: true }); zoom();
})();
