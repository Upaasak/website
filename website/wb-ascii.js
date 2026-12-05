(function () {
  if (window.__wbAscii) return; window.__wbAscii = true;
  var G = {
    W: ['X   X', 'X   X', 'X X X', 'XX XX', 'X   X'], H: ['X   X', 'X   X', 'XXXXX', 'X   X', 'X   X'],
    I: ['XXXXX', '  X  ', '  X  ', '  X  ', 'XXXXX'], S: [' XXXX', 'X    ', ' XXX ', '    X', 'XXXX '],
    T: ['XXXXX', '  X  ', '  X  ', '  X  ', '  X  '], L: ['X    ', 'X    ', 'X    ', 'X    ', 'XXXXX'],
    E: ['XXXXX', 'X    ', 'XXXX ', 'X    ', 'XXXXX'], B: ['XXXX ', 'X   X', 'XXXX ', 'X   X', 'XXXX '],
    O: [' XXX ', 'X   X', 'X   X', 'X   X', ' XXX '], R: ['XXXX ', 'X   X', 'XXXX ', 'X  X ', 'X   X']
  };
  var S = {
    H:['X X','X X','XXX','X X','X X'],O:['XXX','X X','X X','X X','XXX'],M:['X X','XXX','XXX','X X','X X'],E:['XXX','X  ','XX ','X  ','XXX'],
    R:['XX ','X X','XX ','X X','X X'],S:['XXX','X  ','XXX','  X','XXX'],A:[' X ','X X','XXX','X X','X X'],C:['XXX','X  ','X  ','X  ','XXX'],
    P:['XX ','X X','XX ','X  ','X  '],J:['  X','  X','  X','X X','XXX'],T:['XXX',' X ',' X ',' X ',' X '],L:['X  ','X  ','X  ','X  ','XXX'],
    U:['X X','X X','X X','X X','XXX'],B:['XX ','X X','XX ','X X','XX '],N:['XXX','X X','X X','X X','X X'],W:['X X','X X','XXX','XXX','X X']
  };
  var CH = '#@&%#@&%$*';
  var rnd = function () { return CH.charAt((Math.random() * CH.length) | 0); };
  // Letters shimmer only once the visitor does something, so loading stays fast.
  var awake = false;
  ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel'].forEach(function (e) {
    window.addEventListener(e, function () { awake = true; }, {once: true, passive: true});
  });
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function mask(word, small) {
    var rows = [[], [], [], [], []], F = small ? S : G, W = small ? 3 : 5;
    word.split('').forEach(function (c, i) {
      var g = F[c]; if (!g) return;
      for (var r = 0; r < 5; r++) {
        if (i) rows[r].push(0);
        var cells = []; for (var k = 0; k < W; k++) cells.push(g[r].charAt(k) === 'X' ? 1 : 0);
        if (!small) { var d = cells.concat(0); for (var q = 0; q < W; q++) if (cells[q]) d[q + 1] = 1; cells = d; }
        cells.forEach(function (v) { rows[r].push(v); });
      }
    });
    if (small) return rows;
    var out = []; rows.forEach(function (r) { out.push(r, r.slice()); }); return out;
  }
  function init(el) {
    var small = el.hasAttribute('data-small'), n = small ? 2 : 3, m = mask(el.getAttribute('data-wb-ascii') || '', small);
    var grid = m.map(function (row) { return row.map(function (v) { return v ? (small ? [rnd(), rnd()] : [rnd(), rnd(), rnd()]) : null; }); });
    function paint() { el.textContent = grid.map(function (row) { return row.map(function (c) { return c ? c.join('') : (small ? '  ' : '   '); }).join(''); }).join('\n'); }
    paint(); el.__wb = grid;
    if (reduce) return;
    el.__wbTimer = setInterval(function () {
      if (!el.isConnected) { clearInterval(el.__wbTimer); return; }
      // Skip when the tab or this word is not visible, or the header has scrolled away.
      if (!awake || document.hidden || !el.offsetParent || window.scrollY > 600) return;
      grid.forEach(function (row) { row.forEach(function (c) { if (c && Math.random() < (small ? 0.05 : 0.07)) { for (var z = 0; z < c.length; z++) c[z] = rnd(); } }); });
      el.style.transform = Math.random() < 0.08 ? 'translate(' + ((Math.random() * 3 | 0) - 1) + 'px,0)' : 'none';
      paint();
    }, 130);
  }
  function scan() { document.querySelectorAll('pre[data-wb-ascii]').forEach(function (el) { if (!el.__wb || !el.textContent) { clearInterval(el.__wbTimer); init(el); } }); }
  setInterval(scan, 400); scan();
})();
