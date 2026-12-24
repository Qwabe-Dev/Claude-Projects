{
const $ = id => document.getElementById(id), root = document.documentElement;
const all = (sel, el = document) => [...el.querySelectorAll(sel)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const bar = $('bar'), barH = () => parseFloat(getComputedStyle(root).getPropertyValue('--bar'));
const paintChrome = () => { document.querySelector('meta[name=theme-color]').content = getComputedStyle(bar).getPropertyValue('--bg').trim(); };

/* Theme */
const darkOS = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : darkOS.matches;
const nameTheme = () => { $('theme').textContent = isDark() ? 'Light mode' : 'Dark mode'; paintChrome(); };
$('theme').onclick = () => {
  root.dataset.theme = isDark() ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
  nameTheme();
};
darkOS.addEventListener('change', nameTheme);
nameTheme();

/* 100 callers: 15 late ones become 3. Without this script the page shows the finished picture. */
const track = $('track'), stage = $('stage'), swell = $('swell'), crowd = $('crowd'), was = all('.was', crowd), sides = all('#ba button');
let freed = -1, chosen = false;
const showCallers = n => {               // n of the 12 callers no longer wait
  if (n === freed) return;
  freed = n;
  was.forEach((d, i) => d.classList.toggle('wait', i >= n));
  $('pct').textContent = (n < 6 ? 85 : 97) + '%';   // only the two measured figures, never a value in between
  sides.forEach((b, i) => b.setAttribute('aria-pressed', n === i * 12));
};
const pinned = () => root.classList.contains('pin');
sides.forEach((b, i) => b.onclick = () => {
  if (!pinned()) { chosen = true; return showCallers(i * 12); }
  const start = track.getBoundingClientRect().top + scrollY - barH();
  scrollTo({ top: start + i * (track.offsetHeight - stage.offsetHeight) * .85, behavior: 'smooth' });
});

/* One scroll handler. It never moves the page, and it changes only transform, opacity and classes. */
const fields = all('main [data-field],footer'), spots = all('#nav a[href^="#"]').map(a => [a, $(a.hash.slice(1))]);
const week = all('#week i');
let ticking = false, moving = false;
const onScroll = () => {
  ticking = false;
  const vh = innerHeight, line = barH();
  const under = fields.find(f => { const r = f.getBoundingClientRect(); return r.top <= line + 1 && r.bottom > line + 1; }) || fields[0];
  if (bar.dataset.field !== under.dataset.field) { bar.dataset.field = under.dataset.field; paintChrome(); }
  let here = null;
  for (const s of spots) if (s[1].getBoundingClientRect().top <= vh * .3) here = s;
  if (vh + scrollY >= root.scrollHeight - 2) here = spots[spots.length - 1];
  for (const s of spots) s === here ? s[0].setAttribute('aria-current', 'location') : s[0].removeAttribute('aria-current');
  if (!moving) return;

  if (scrollY < vh * 1.4) $('face').style.transform = `translate3d(0,${(scrollY * .1).toFixed(1)}px,0)`;

  if (pinned()) {
    const run = track.offsetHeight - stage.offsetHeight, gone = line - track.getBoundingClientRect().top;
    showCallers(Math.round(clamp((gone / run - .12) / .58) * 12));
    // As the scene leaves, one dot grows into the black field that follows
    const s = clamp((gone - run) / (vh * .62));
    swell.style.visibility = s > 0 ? 'visible' : 'hidden';
    if (s > 0) swell.style.transform = `scale(${(.02 + s * s * 2.3).toFixed(4)})`;
  } else {                               // on a phone the change happens as the dots cross the screen
    const r = crowd.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) chosen = false;
    if (!chosen) showCallers(Math.round(clamp((vh * .95 - r.bottom) / (vh * .2)) * 12));
  }
  const w = $('week').getBoundingClientRect();
  if (w.top < vh * 1.3 && w.bottom > -200) {
    const p = clamp((vh * .98 - w.top) / (vh * .36)) * week.length;
    week.forEach((d, i) => { d.style.opacity = clamp(p - i, .16, 1); });
  }
};
const poke = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };

/* Measure, so enlarged text never clips or crowds the screen */
const fit = () => {
  const rem = parseFloat(getComputedStyle(root).fontSize);
  root.classList.toggle('big', rem > 20 && innerWidth < rem * 24);
  const nav = $('nav').offsetHeight, two = getComputedStyle(bar).display === 'block', id = two ? $('nav').offsetTop : 0;
  bar.classList.toggle('tall', (two ? nav : bar.offsetHeight) > 90);
  const stuck = !bar.classList.contains('tall');
  root.style.setProperty('--bar', (stuck ? two ? nav : bar.offsetHeight : 0) + 'px');
  root.style.setProperty('--idrow', id + 'px');
  $('out').classList.toggle('tall', $('out').offsetHeight > innerHeight * .4);
  root.classList.toggle('pin', moving && innerWidth > 860);
  if (pinned() && (stage.scrollHeight > stage.clientHeight + 1 || innerHeight < 600)) root.classList.remove('pin');
  if (pinned()) {
    const d = crowd.children[82].getBoundingClientRect(), b = stage.getBoundingClientRect();
    swell.style.left = d.left - b.left + d.width / 2 + 'px'; swell.style.top = d.top - b.top + d.height / 2 + 'px';
  } else swell.style.visibility = 'hidden';
  poke();
};
const setMotion = () => {
  moving = !calm.matches;
  if (!moving) { $('face').style.transform = ''; week.forEach(d => { d.style.opacity = ''; }); showCallers(12); }
  fit();
};
calm.addEventListener('change', setMotion);
addEventListener('scroll', poke, { passive: true });
addEventListener('resize', fit);
new ResizeObserver(fit).observe($('nav'));
if (document.fonts) document.fonts.ready.then(fit);
setMotion();
addEventListener('beforeprint', () => { showCallers(12); all('details').forEach(d => { d.open = true; }); });

/* Hold race: runs in real seconds, and can be ended early. The button never loses focus. */
const lanes = all('#race .lane').map(l => ({ nums: all('strong', l), fill: l.querySelector('.fill'), inner: l.querySelector('.fill>div'), full: +l.querySelector('.fill').dataset.s }));
const holdBtn = $('hold');
let holding = 0;
const setLane = (l, s) => {              // slide the fill in and its label back, so the label never moves
  const at = Math.min(s, l.full), left = 1 - (calm.matches ? Math.floor(at) : at) / l.full, x = left * l.full / 18 * 100;
  l.fill.style.transform = x ? `translateX(${-x}%)` : '';
  l.inner.style.transform = x ? `translateX(${x}%)` : '';
  l.nums.forEach(n => { const t = Math.floor(at) + ' s'; if (n.textContent !== t) n.textContent = t; });
};
const endHold = (say, label) => { cancelAnimationFrame(holding); holding = 0; lanes.forEach(l => setLane(l, l.full)); $('holdnote').textContent = say; holdBtn.textContent = label; };
holdBtn.onclick = () => {
  if (holding) return endHold('You hung up. The bars show the full waits.', 'Put me on hold');
  const t0 = performance.now();
  let told = false;
  $('holdnote').textContent = 'You’re on hold.'; holdBtn.textContent = 'Hang up';
  const step = now => {
    const s = Math.max(0, (now - t0) / 1000);
    if (s >= 18) return endHold('Now the old queue has answered too.', 'Hold again');
    lanes.forEach(l => setLane(l, s));
    if (s >= 10 && !told) { told = true; $('holdnote').textContent = 'The new queue has answered. The old one still has 8 seconds to go.'; }
    holding = requestAnimationFrame(step);
  };
  holding = requestAnimationFrame(step);
};

/* Year in figures. The counts live in the page's table; the answer rate is always worked out from them. */
const longName = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December' };
const months = $('months'), radios = all('input', months);
const year = all('table tbody tr').map((r, i) => {
  const [m, handled, missed, , aht] = [...r.cells].map(c => c.textContent), h = +handled.replace(/,/g, ''), x = +missed;
  const rate = h / (h + x) * 100, shown = rate.toFixed(1) + '%';
  r.cells[3].textContent = shown; months.querySelectorAll('.pc')[i].textContent = shown;
  return { m, handled, missed, rate, shown, aht };
});
const rates = year.map(y => y.rate);
$('monthsay').textContent = `Contacts answered each month, between ${Math.min(...rates).toFixed(1)}% and ${Math.max(...rates).toFixed(1)}%. Pick a month to read its figures.`;
const readMonth = i => {
  const y = year[i], [mon, yr, part] = y.m.split(' ');
  $('rM').textContent = `${longName[mon]} ${yr}${part ? ', part month' : ''}`;
  $('rR').textContent = y.shown; $('rH').textContent = y.handled; $('rX').textContent = y.missed; $('rA').textContent = y.aht;
};
const pick = i => { i = (i + 12) % 12; if (!radios[i].checked) { radios[i].checked = true; readMonth(i); } };
months.addEventListener('change', e => readMonth(+e.target.value));
months.addEventListener('pointermove', e => {
  const under = e.pointerType === 'mouse' ? e.target : document.elementFromPoint(e.clientX, e.clientY);
  const l = under && under.closest('.months label');
  if (l) pick(+l.firstElementChild.value);
});
$('prev').onclick = () => pick(radios.findIndex(r => r.checked) - 1);
$('next').onclick = () => pick(radios.findIndex(r => r.checked) + 1);
readMonth(radios.findIndex(r => r.checked));

/* Staffing calculator */
const ids = ['n', 'c', 'h', 't', 'g'], S = {}, form = $('ctl');
const secs = s => s < 1 ? 'under 1 s' : s < 90 ? Math.round(s) + ' s' : s < 5400 ? Math.round(s / 60) + ' min' : (s / 3600).toFixed(1) + ' h';
const people = n => n + (n === 1 ? ' agent' : ' agents');
let need = 0, saying = 0, plan = null;
const longSlider = v => { $('n').max = v > 40 ? 140 : 40; };   // the largest team it can ask for is 125
const calc = quiet => {
  ids.forEach(i => { S[i] = +$(i).value; });
  need = Erlang.agentsFor(S.c, S.h, S.t, S.g / 100);
  longSlider(Math.max(need, S.n));
  const p = plan = Erlang.plan(S.c, S.h, S.n, S.t);
  const shown = { n: S.n, c: S.c, h: S.h + ' s', t: S.t + ' s', g: S.g + '%' }, spoken = { n: people(S.n), c: S.c + ' calls an hour', h: S.h + ' seconds', t: S.t + ' seconds', g: S.g + ' percent' };
  ids.forEach(i => {
    const el = $(i);
    $(i + 'O').textContent = shown[i]; el.setAttribute('aria-valuetext', spoken[i]);
    el.style.setProperty('--p', (S[i] - el.min) / (el.max - el.min));
  });
  $('mark').style.setProperty('--m', (need - 1) / ($('n').max - 1)); $('mark').classList.toggle('on', need !== S.n);
  $('out').classList.toggle('met', S.n >= need);
  $('sl').parentNode.classList.toggle('words', !p.stable);
  $('sl').nextElementSibling.hidden = !p.stable;
  $('sl').textContent = p.stable ? Math.floor(p.level * 100) + '%' : 'Can’t keep up';
  $('slt').textContent = `of calls answered within ${S.t} seconds`;
  $('asa').textContent = p.stable ? secs(p.wait) : 'Keeps growing';
  $('occ').textContent = p.stable ? Math.round(p.busy * 100) + '%' : 'All of them';
  $('lq').textContent = p.stable ? (p.queue < 10 ? p.queue.toFixed(1) : Math.round(p.queue)) : 'Keeps growing';
  $('advice').textContent = !p.stable ? `Calls arrive faster than ${people(S.n)} can clear them. You need ${need} to hit ${S.g}%.`
    : S.n < need ? `Add ${need - S.n} more to reach ${S.g}%. That makes ${people(need)}.`
    : S.n > need ? `You’d still reach ${S.g}% with ${people(need)}, so ${S.n - need} could be coaching or on a break.`
    : need === 1 ? `One agent is enough for ${S.g}%, but nobody covers their breaks.`
    : `That meets ${S.g}% with nobody to spare. Lose one agent and you miss it.`;
  $('apply').textContent = S.n === need ? `${people(need)} set` : `Set to ${people(need)}`;
  $('apply').setAttribute('aria-disabled', S.n === need);
  clearTimeout(saying);
  if (!quiet) saying = setTimeout(() => { $('said').textContent = (p.stable ? `${$('sl').textContent} ${$('slt').textContent}. ` : '') + $('advice').textContent; }, 700);
};
const change = () => { calc(); restart(); };
form.addEventListener('submit', e => e.preventDefault());
form.addEventListener('input', change);
all('.set button').forEach(b => {        // tap for one step, press and hold to keep going
  const el = $(b.dataset.for), by = b.dataset.by * el.step;
  const go = () => { const v = clamp(+el.value + by, +el.min, +el.max); if (v !== +el.value) { el.value = v; change(); } };
  let t = 0, held = false;
  b.addEventListener('pointerdown', () => { held = false; const more = () => { held = true; go(); t = setTimeout(more, 90); }; t = setTimeout(more, 450); });
  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(n => b.addEventListener(n, () => clearTimeout(t)));
  b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('click', () => { if (!held) go(); held = false; });
});
$('apply').onclick = () => { if (S.n !== need) { longSlider(need); $('n').value = need; change(); } };
$('again').onclick = () => { longSlider(6); form.reset(); change(); };

/* The same queue, played out caller by caller at 20 times real speed.
   Every change replays the same stream of random numbers, so dragging a slider shows the effect
   of that slider and not of luck. The seed is one whose run sits close to the long-run average. */
const cv = $('sim'), g = cv.getContext('2d'), SPEED = 20, HOUR = 3600, WARM = 2 * HOUR, SAMPLE = 20 * HOUR;
let seed = 0;
const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ex = m => -Math.log(1 - rnd()) * m;
let W = 0, CH = 0, clock = 0, next = 0, seats = [], line = [], done = 0, quick = 0, playing = !calm.matches, seen = false, last = 0;
const advance = dt => {
  const end = clock + dt;
  for (;;) {
    let k = 0; for (let i = 1; i < seats.length; i++) if (seats[i].until < seats[k].until) k = i;
    const free = line.length ? Math.max(clock, seats[k].until) : Infinity;
    if (Math.min(next, free) > end) break;
    if (free <= next) {
      const who = line.shift();
      done++; if (free - who.came <= S.t) quick++;
      seats[k].until = free + ex(S.h); seats[k].who = who; clock = free;
    } else { clock = next; line.push({ came: next }); next += ex(HOUR / S.c); }
  }
  clock = end;
};
const restart = () => {
  const oldLine = line, oldSeats = seats;
  seed = 7822; clock = done = quick = 0; next = ex(HOUR / S.c); line = [];
  seats = Array.from({ length: S.n }, () => ({ until: 0, who: null }));
  if (plan.stable) { advance(WARM); done = quick = 0; advance(SAMPLE); } else advance(HOUR);
  const from = (c, o) => { c.x = o && o.x != null ? o.x : null; c.y = o ? o.y : 0; };
  line.forEach((c, i) => from(c, oldLine[i]));
  seats.forEach((s, i) => { if (s.who) from(s.who, oldSeats[i] && oldSeats[i].who); });
  if (!playing || !seen) paint(1);
};
const PINK = '#ff7d8f', GOLD = '#fabf13';
const paint = pull => {                  // pull: how far each caller moves towards their place this frame
  if (!W) return;
  g.clearRect(0, 0, W, CH);
  const small = W < 640, half = small ? W : W * .5 - 28, boxH = small ? 104 : 178, wish = Math.min(32, parseFloat(getComputedStyle(root).fontSize));
  g.font = `600 ${wish}px Archivo, sans-serif`;
  const fs = wish * Math.min(1, half / g.measureText(`${line.length} holding, ${line.length} past ${S.t} seconds`).width);
  g.font = `600 ${fs}px Archivo, sans-serif`;
  const disc = (x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); };
  const move = (c, x, y, fromX) => { if (c.x == null) { c.x = fromX; c.y = y; } c.x += (x - c.x) * pull; c.y += (y - c.y) * pull; };
  const busy = seats.filter(s => s.until > clock).length;

  // Agents: the largest discs that fit their half
  let step = small ? 64 : 116;
  while (Math.ceil(S.n / Math.floor(half / step)) * step > boxH) step -= .5;
  const per = Math.floor(half / step), r = step * .43, top = fs + 16, place = i => [r + 1 + (i % per) * step, top + r + Math.floor(i / per) * step];
  g.fillStyle = '#fff'; g.fillText(`${busy} of ${S.n} agents on a call`, 0, fs);
  g.strokeStyle = '#7b7466'; g.lineWidth = 2;
  seats.forEach((s, i) => { const [x, y] = place(i); g.beginPath(); g.arc(x, y, r - 1, 0, 7); g.stroke(); });

  // The line: every place is marked, so an empty queue is something you can see
  const ox = small ? 0 : W * .5 + 28, oy = small ? top + 112 : 0, gap = small ? 25 : 32, qr = gap * .38, across = Math.floor((W - ox) / gap), rows = small ? 2 : 5, room = across * rows;
  const late = line.reduce((n, c) => n + (clock - c.came > S.t), 0), say = line.length ? `${line.length} holding` : 'Nobody holding';
  g.fillStyle = '#fff'; g.fillText(say, ox, oy + fs);
  if (late) { const x = ox + g.measureText(say).width; g.fillStyle = PINK; g.fillText(`, ${late} past ${S.t} seconds`, x, oy + fs); }
  const spot = i => [ox + qr + 1 + (i % across) * gap, oy + fs + 16 + qr + Math.floor(i / across) * gap];
  for (let i = line.length; i < room; i++) disc(...spot(i), 2, '#7b7466');
  for (let i = Math.min(line.length, room) - 1; i >= 0; i--) {
    const c = line[i], [x, y] = spot(i);
    move(c, x, y, pull === 1 ? x : W + 20);
    disc(c.x, c.y, qr, clock - c.came > S.t ? PINK : '#fff');
  }
  seats.forEach((s, i) => {
    if (!s.who) return;
    if (s.until <= clock) { s.who = null; return; }
    const [x, y] = place(i); move(s.who, x, y, x);
    disc(s.who.x, s.who.y, qr + (r - qr) * clamp(1 - Math.hypot(x - s.who.x, y - s.who.y) / 140), GOLD);
  });
  $('run').textContent = plan.stable
    ? `This run: ${Math.round(quick / done * 100)}% of ${done.toLocaleString('en-GB')} calls answered within ${S.t} seconds. Playing at ${SPEED} times real speed.`
    : `This run started with an empty queue an hour ago. It plays at ${SPEED} times real speed.`;
};
const loop = now => {
  if (!playing || !seen) { last = 0; return; }
  const dt = Math.min(.1, Math.max(0, (now - last) / 1000));
  last = now; advance(dt * SPEED); paint(1 - Math.exp(-dt * 8)); requestAnimationFrame(loop);
};
const go = () => { if (!last && playing && seen) { last = performance.now(); requestAnimationFrame(loop); } };
const size = () => {
  const d = Math.min(2, devicePixelRatio || 1);
  W = cv.clientWidth; CH = cv.clientHeight; cv.width = W * d; cv.height = CH * d; g.setTransform(d, 0, 0, d, 0, 0);
  line.forEach(c => { c.x = null; }); seats.forEach(s => { if (s.who) s.who.x = null; }); paint(1);
};
$('play').onclick = () => { playing = !playing; $('play').textContent = playing ? 'Pause' : 'Play'; go(); };
$('play').textContent = playing ? 'Pause' : 'Play';
calc(true); restart();
new ResizeObserver(size).observe(cv);
new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; go(); }).observe(cv);
if (document.fonts) document.fonts.ready.then(() => paint(1));

/* Contact */
if (navigator.clipboard) {
  $('copy').hidden = false;
  $('copy').onclick = async () => {
    try { await navigator.clipboard.writeText('ahgumede1@gmail.com'); $('copy').textContent = 'Email copied'; }
    catch (e) { $('copy').textContent = 'Couldn’t copy'; }
    setTimeout(() => { $('copy').textContent = 'Copy email'; }, 2500);
  };
}
const mail = $('mail'), inputs = all('.field :is(input,textarea)', mail), send = $('send'), sent = $('sent');
const wrong = { name: 'Enter your name.', email: 'Enter an email address, like name@example.com.', message: 'Write a message.' };
const check = el => {
  const bad = !el.validity.valid || !el.value.trim();
  $(el.id + '-e').textContent = bad ? wrong[el.id] : '';
  bad ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
  return !bad;
};
mail.noValidate = true;
inputs.forEach(el => {
  el.addEventListener('blur', () => { if (el.value) check(el); });
  el.addEventListener('input', () => { if (el.hasAttribute('aria-invalid')) check(el); });
});
let sending = false;
mail.addEventListener('submit', async e => {
  e.preventDefault();
  if (sending) return;
  if (mail.classList.contains('done')) { mail.classList.remove('done'); sent.textContent = ''; send.textContent = 'Send message'; inputs[0].focus(); return; }
  const bad = inputs.filter(el => !check(el));
  if (bad.length) { bad[0].focus(); return; }
  sending = true; send.setAttribute('aria-disabled', 'true'); send.textContent = 'Sending…'; sent.textContent = '';
  try {
    const r = await fetch(mail.action, { method: 'POST', body: new FormData(mail), headers: { Accept: 'application/json' } });
    if (!r.ok) throw 0;
    mail.reset(); mail.classList.add('done'); sent.textContent = 'Message sent. Thank you.'; send.textContent = 'Write another message'; sent.focus({ preventScroll: true });
    if (sent.getBoundingClientRect().top < barH() + 20) sent.scrollIntoView({ block: 'center' });
  } catch (err) {
    sent.innerHTML = 'That didn’t send. Your message is still here. Try again, or email <a href="mailto:ahgumede1@gmail.com">ahgumede1@gmail.com</a>.'; send.textContent = 'Send message';
  }
  sending = false; send.removeAttribute('aria-disabled');
});
}
