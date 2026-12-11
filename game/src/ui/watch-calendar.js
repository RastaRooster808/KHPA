/* ============================== v4.4 THE WATCH AND THE CALENDAR ============================== */
// The HUD clock is a watch: it shows the game's weekday and time ("⌚ Sun · ☀ 9:40 AM"). Tap it for the calendar: the game's
// week, today marked, and what's on. The game keeps its own week, not the real calendar: a new day starts at each sunrise, a
// game day lasts about 15 minutes of play, and every 7th day is Sunday (drumDay(): the whole Sea View drum circle comes out with
// dancers, and the Kaimū market has its drums).
var WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];   // index 6 = drumDay()
function gameWeekday(d) { var n = (V5.market && V5.market.drumEvery) || 7; return ((((d == null ? save.day : d) | 0) % n) + n) % n; }
function weekdayName(d, short) { var w = gameWeekday(d), s = WEEK_DAYS[w] || 'Day ' + (w + 1); return short ? s.slice(0, 3) : s; }
var _refreshHUD44w = refreshHUD; refreshHUD = function () {
  _refreshHUD44w(); var c = $('clock'); if (!c) return;
  var t = (isNight() ? '☾ ' : '☀ ') + clockText(save.tod) + (isNight() ? ' · night' : '');
  c.textContent = '⌚ ' + weekdayName(null, true) + ' · ' + t;
  c.setAttribute('aria-label', 'Watch: ' + weekdayName() + ', ' + clockText(save.tod) + ', game day ' + ((save.day | 0) + 1) + '. Open the calendar');
};
function openCalendar() {
  if (cs || (blocked() && !openSet.calendar)) return;
  var d = save.day | 0, w = gameWeekday(d), start = d - w, toSun = (6 - w + 7) % 7, list = $('cal-week');
  $('cal-now').textContent = 'Today is ' + weekdayName(d) + ', game day ' + (d + 1) + ' · ' + clockText(save.tod) + (isNight() ? ' (night)' : '') + '. ' + (toSun === 0 ? 'It\'s Sunday: the whole drum circle is out at Sea View!' : 'Sunday is in ' + toSun + (toSun === 1 ? ' day.' : ' days.'));
  list.innerHTML = '';
  for (var i = 0; i < 7; i++) {
    var li = document.createElement('li'), dn = start + i, sun = i === 6; li.className = 'cal-day' + (dn === d ? ' today' : '') + (sun ? ' sun' : '');
    var h = document.createElement('b'); h.textContent = WEEK_DAYS[i].slice(0, 3); li.appendChild(h);
    var n = document.createElement('span'); n.className = 'cal-n'; n.textContent = 'Day ' + (dn + 1); li.appendChild(n);
    var ev = document.createElement('span'); ev.className = 'cal-ev'; ev.textContent = sun ? '🥁 Drum circle' : (dn === d ? 'Today' : ''); li.appendChild(ev);
    li.setAttribute('aria-label', WEEK_DAYS[i] + ', game day ' + (dn + 1) + (dn === d ? ', today' : '') + (sun ? ': the whole drum circle at Sea View, and drums at the Kaimū market' : ''));
    list.appendChild(li);
  }
  $('cal-note').textContent = 'Sundays: the whole Sea View drum circle comes out with dancers (sit in for more KC), and the Kaimū market has its drums. Every other day a small group practises at Sea View' + (ch3Done() ? ', and the Kaimū market is open 8 AM to 4 PM.' : '.') + ' The game keeps its own week: a new day starts at sunrise, and a game day lasts about 15 minutes of play (the clock stops in scenes and menus).';
  openOverlay('calendar'); setTimeout(function () { $('cal-close').focus(); }, 20);
}
(function watchInit() {
  var c = $('clock'); if (c) c.addEventListener('click', function () { openCalendar(); });
  var x = $('cal-close'); if (x) x.addEventListener('click', function () { closeOverlay('calendar'); var k = $('clock'); if (k) k.focus(); });
})();
DEBUG_EXTRA.push({ openCalendar: openCalendar, gameWeekday: gameWeekday, weekdayName: weekdayName, drumDay: drumDay, refreshHUD: function () { refreshHUD(); }, openSet: openSet });
