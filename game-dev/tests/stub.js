// A stand-in for three.js r128 for headless tests: every property is a callable proxy and numbers come out as 0.
(function () {
  function P() {
    var store = {}, f = function () {};
    return new Proxy(f, {
      get: function (t, k) {
        if (k === Symbol.toPrimitive) return function (hint) { return hint === 'string' ? '' : 0; };
        if (k === 'valueOf') return function () { return 0; };
        if (k === 'toString') return function () { return ''; };
        if (k === 'then') return undefined;
        if (k === Symbol.iterator) return function () { return { next: function () { return { done: true }; } }; };
        if (k === 'length') return 0;
        if (k in store) return store[k];
        var v = P(); store[k] = v; return v;
      },
      set: function (t, k, v) { store[k] = v; return true; },
      apply: function () { return P(); },
      construct: function () { return P(); },
      has: function () { return true; }
    });
  }
  window.THREE = P();
})();
