/* Explore the ʻĀina · Crew Rooms network (v2.3)
 * Online crew rooms over Supabase Realtime (project khpa-crew-rooms): Presence (who is in the room) and Broadcast (positions,
 * preset emotes). Nothing is stored: no database tables, no chat, nicknames only. Room codes are made by a grown-up and shared
 * privately. The publishable "anon" key below is meant to sit in web pages; it can only use Realtime channels.
 * Adapters: 'supabase' (online; loads supabase-js from jsDelivr the first time a room is used) and 'local' (BroadcastChannel:
 * tabs in the same browser, used for testing; add ?crewnet=local to the page address).
 *
 * CrewNet.connect({ code, me: {id, nick, color, host}, onPresence(list), onMessage(event, payload), onStatus(status, detail) })
 *   -> Promise of { send(event, payload), track(meta), leave() }
 */
(function () {
  'use strict';
  var SUPABASE_URL = 'https://bgmwnixvphbmfndbgdqc.supabase.co';
  var SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJnbXduaXh2cGhibWZuZGJnZHFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQxNjE2OTQsImV4cCI6MjEwOTczNzY5NH0.K0cBCEP9J123RUvkPMNCZdzX15Zld29aKil4er6tPEk';
  var LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
  var TOPIC = 'khpa-crew-';
  var EVENTS = ['pos', 'emote', 'kick', 'did', 'moa', 'mf', 'cm', 'cap'];   // v2.5: moa = crew moa battles (asks, answers and moves only); v3.3: mf = real-time Moa Fight (asks and answers here, inputs on the fight's own channel); v5.6: cm = crew mission counts; v6.0: cap = Capoeira online (asks and answers here, presses on the match's own channel)
  var client = null, libPromise = null;
  function loadLib() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve(window.supabase);
    if (libPromise) return libPromise;
    libPromise = new Promise(function (ok, fail) {
      var s = document.createElement('script'); s.src = LIB; s.async = true; s.crossOrigin = 'anonymous';
      s.onload = function () { window.supabase && window.supabase.createClient ? ok(window.supabase) : fail(new Error('lib')); };
      s.onerror = function () { libPromise = null; fail(new Error('lib')); };
      document.head.appendChild(s);
    });
    return libPromise;
  }
  function flatten(state) {   // presence state {key: [meta...]} -> [meta]
    var out = []; Object.keys(state || {}).forEach(function (k) { var m = state[k] && state[k][0]; if (m) out.push(m); }); return out;
  }
  var adapters = {
    supabase: function (o) {
      return loadLib().then(function (lib) {
        if (!client) client = lib.createClient(SUPABASE_URL, SUPABASE_KEY, { realtime: { params: { eventsPerSecond: 10 } } });
        return new Promise(function (ok, fail) {
          var ch = client.channel(TOPIC + o.code, { config: { broadcast: { self: false }, presence: { key: o.me.id } } }), done = false;
          ch.on('presence', { event: 'sync' }, function () { o.onPresence(flatten(ch.presenceState())); });
          EVENTS.forEach(function (ev) { ch.on('broadcast', { event: ev }, function (msg) { o.onMessage(ev, msg.payload); }); });
          var to = setTimeout(function () { if (!done) { done = true; try { client.removeChannel(ch); } catch (e) {} fail(new Error('timeout')); } }, 12000);
          ch.subscribe(function (status) {
            if (status === 'SUBSCRIBED' && !done) {
              done = true; clearTimeout(to);
              ch.track(o.me).then(function () {
                ok({ send: function (ev, p) { return ch.send({ type: 'broadcast', event: ev, payload: p }); },
                     track: function (m) { return ch.track(m); },
                     leave: function () { try { ch.untrack(); } catch (e) {} try { client.removeChannel(ch); } catch (e) {} } });
              }, fail);
            } else if ((status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') && !done) { done = true; clearTimeout(to); fail(new Error(status)); }
            else if (done && (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED')) o.onStatus('lost', status);
          });
        });
      });
    },
    local: function (o) {   // same browser, other tabs: a stand-in for testing without the network
      return new Promise(function (ok) {
        var bc = new BroadcastChannel(TOPIC + o.code), peers = {}, me = o.me, alive = true;
        function list() { var l = [me]; Object.keys(peers).forEach(function (k) { if (Date.now() - peers[k].t < 6000) l.push(peers[k].m); else delete peers[k]; }); return l; }
        function hello(kind) { bc.postMessage({ k: kind, m: me }); }
        bc.onmessage = function (e) {
          var d = e.data || {}; if (!alive) return;
          if (d.k === 'hello' || d.k === 'here') { var isNew = !peers[d.m.id]; peers[d.m.id] = { m: d.m, t: Date.now() }; if (d.k === 'hello') hello('here'); if (isNew || d.k === 'here') o.onPresence(list()); }
          else if (d.k === 'bye') { delete peers[d.id]; o.onPresence(list()); }
          else if (d.k === 'msg') o.onMessage(d.ev, d.p);
        };
        var beat = setInterval(function () { hello('here'); o.onPresence(list()); }, 2000);
        hello('hello'); setTimeout(function () { o.onPresence(list()); }, 150);
        ok({ send: function (ev, p) { bc.postMessage({ k: 'msg', ev: ev, p: p }); return Promise.resolve(); },
             track: function (m) { me = m; hello('here'); return Promise.resolve(); },
             leave: function () { alive = false; clearInterval(beat); bc.postMessage({ k: 'bye', id: me.id }); bc.close(); } });
      });
    }
  };
  var mode = /[?&]crewnet=local\b/.test(location.search) ? 'local' : 'supabase';
  window.CrewNet = {
    mode: function () { return mode; },
    connect: function (o) { return adapters[mode](o); },
    // Room codes: 6 letters and digits that are hard to mix up (no 0/O, 1/I/L), shown as ABC-123
    makeCode: function () { var A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', s = ''; var r = new Uint32Array(6); (window.crypto || window.msCrypto).getRandomValues(r); for (var i = 0; i < 6; i++) s += A[r[i] % A.length]; return s; },
    cleanCode: function (c) { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0'); return /^[A-HJKMNP-Z2-9]{6}$/.test(c) ? c : null; },
    show: function (c) { return c.slice(0, 3) + '-' + c.slice(3); }
  };
})();
