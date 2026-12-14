/* ---------- Sample data ---------- */
function sampleCSV(count) {
  var seed = 7;
  function rnd() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  var first = ['Ada', 'Grace', 'Linus', 'Margaret', 'Alan', 'Katherine', 'Tim', 'Barbara', 'Dennis', 'Radia', 'Ken', 'Frances', 'Guido', 'Hedy', 'Edsger', 'Sophie', 'Niklaus', 'Annie', 'Bjarne', 'Shafi'];
  var last = ['Lovelace', 'Hopper', 'Torvalds', 'Hamilton', 'Turing', 'Johnson', 'Berners-Lee', 'Liskov', 'Ritchie', 'Perlman', 'Thompson', 'Allen', 'van Rossum', 'Lamarr', 'Dijkstra', 'Wilson', 'Wirth', 'Easley', 'Stroustrup', 'Goldwasser'];
  var cities = ['Bangkok', 'Berlin', 'Lisbon', 'Nairobi', 'Osaka', 'São Paulo', 'Toronto', 'Melbourne', 'Seoul', 'Mexico City', 'Oslo', 'Chiang Mai'];
  var plans = ['Free', 'Starter', 'Team', 'Business', 'Enterprise'];
  var notes = ['', '', '', 'Prefers email', 'Asked about "annual" billing', 'Referred by a friend, very happy', 'Migrated from legacy plan;\nneeds onboarding call', 'VIP', 'Requested invoice in EUR'];
  var lines = ['id,name,email,city,plan,seats,mrr,active,signup_date,last_login,notes'];
  for (var i = 1; i <= count; i++) {
    var f = pick(first), l = pick(last), plan = pick(plans), seats = plan === 'Free' ? 1 : 1 + Math.floor(rnd() * (plan === 'Enterprise' ? 400 : 40));
    var mrr = plan === 'Free' ? '0' : (seats * [0, 0, 8, 12, 20, 35][plans.indexOf(plan) + 1] * (0.8 + rnd() * 0.4)).toFixed(2);
    var d = new Date(Date.UTC(2019, 0, 1) + Math.floor(rnd() * 6 * 365) * 86400000);
    var ll = new Date(d.getTime() + Math.floor(rnd() * 400 * 86400000) + Math.floor(rnd() * 86400000));
    var note = pick(notes);
    var nm = f + ' ' + l;
    var email = (f + '.' + l).toLowerCase().replace(/[^a-z.]/g, '') + i + '@example.com';
    var city = pick(cities);
    var row = [i, nm, email, city, plan, seats, mrr, rnd() > 0.18 ? 'true' : 'false', d.toISOString().slice(0, 10),
               rnd() > 0.05 ? ll.toISOString().slice(0, 19).replace('T', ' ') : '', note];
    lines.push(row.map(function (v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','));
  }
  return lines.join('\n') + '\n';
}

