import pathlib
def edit(p, a, b):
    f = pathlib.Path(p); t = f.read_text(encoding="utf-8"); assert a in t, (p, a)
    f.write_text(t.replace(a, b, 1), encoding="utf-8", newline="\n")
edit("tools/build.mjs", "<script src=\"/enhance.js\"${needsCms ? ' data-cms' : ''} defer></script>",
     "<script src=\"/enhance.js\"${needsCms ? ' data-cms' : ''}${/<canvas/.test(page.html) ? ' data-eager' : ''} defer></script>")
a = "  // Wait until the static page has loaded and the browser is idle, so enhancement never delays it."
t = pathlib.Path("tools/enhance.js").read_text(encoding="utf-8")
i = t.index(a); j = t.index("    .then(function () { return needsCms", i)
new = """  // Pages with canvas drawings start once loaded and idle. The others already look complete, so they
  // start on the first interaction (or after 10 s), leaving the first paint alone.
  var eager = document.currentScript.hasAttribute('data-eager');
  new Promise(function (resolve) {
    var events = ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'];
    var started = false;
    function start() {
      if (started) return;
      started = true;
      events.forEach(function (e) { window.removeEventListener(e, start); });
      (window.requestIdleCallback || setTimeout)(resolve, {timeout: 500});
    }
    if (!eager) events.forEach(function (e) { window.addEventListener(e, start, {passive: true}); });
    function loaded() { if (eager) start(); else setTimeout(start, 10000); }
    if (document.readyState === 'complete') loaded();
    else window.addEventListener('load', loaded);
  })
"""
t = t[:i] + new + t[j:]
t = t.replace("var needsCms = document.currentScript", "var needsCms = document.currentScript", 1)
pathlib.Path("tools/enhance.js").write_text(t, encoding="utf-8", newline="\n")
edit("tools/build.mjs", "  return local + '\n' + logic[0] + '\n'",
     "  return local.replace(/<link[^>]*href=\"https:\/\/fonts\.(googleapis|gstatic)\.com\/?\"[^>]*>\n?/g, '') + '\n' + logic[0] + '\n'")
