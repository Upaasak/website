// Progressive enhancement for pre-rendered pages (added by tools/build.mjs).
// The HTML already holds the full content. This boots the live page runtime out of sight and
// swaps it in once its content is ready. If anything fails, the static copy simply stays.
(function () {
  'use strict';
  var page = document.documentElement.getAttribute('data-wb-page');
  var staticRoot = document.getElementById('wb-static');
  if (!page || !staticRoot || !window.fetch) return;

  function script(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  var needsCms = document.currentScript.hasAttribute('data-cms');
  var realFetch = window.fetch.bind(window);
  var source;
  // Wait until the static page has loaded and the browser is idle, so enhancement never delays it.
  new Promise(function (resolve) {
    function idle() { (window.requestIdleCallback || setTimeout)(resolve, {timeout: 1500}); }
    if (document.readyState === 'complete') idle();
    else window.addEventListener('load', idle);
  })
    .then(function () { return needsCms ? script('/cms.js') : null; })
    .then(function () { return realFetch('/_dc/' + page + '.html'); })
    .then(function (r) { if (!r.ok) throw new Error('template ' + r.status); return r.text(); })
    .then(function (text) { source = text; return script('/vendor/react.js'); })
    .then(function () { return script('/vendor/react-dom.js'); })
    .then(function () { return window.WB ? window.WB.load() : null; })
    .then(function () {
      document.body.classList.add('wb-pending');
      var doc = new DOMParser().parseFromString(source, 'text/html');
      Array.prototype.slice.call(doc.head.childNodes).concat(Array.prototype.slice.call(doc.body.childNodes))
        .forEach(function (n) { document.body.appendChild(document.importNode(n, true)); });
      // The runtime re-reads its own URL for the raw template; hand it the template file.
      window.fetch = function (url, opts) {
        if (url === location.href) { window.fetch = realFetch; return Promise.resolve(new Response(source)); }
        return realFetch(url, opts);
      };
      return script('/support.js');
    })
    .then(waitUntilReady)
    .then(swap)
    .catch(function (err) {
      console.warn('[enhance] keeping the static page:', err && err.message);
      var live = document.getElementById('dc-root');
      if (live) live.remove();
      document.body.classList.remove('wb-pending');
    });

  function waitUntilReady() {
    return new Promise(function (resolve, reject) {
      var started = Date.now();
      (function check() {
        var root = document.getElementById('dc-root');
        if (root && root.querySelector('[data-screen-label="Error"], .sc-logic-error')) return reject(new Error('page error'));
        if (root && root.querySelector('a[href]') && !root.querySelector('[data-screen-label="Loading"]')) {
          return setTimeout(resolve, 150);
        }
        if (Date.now() - started > 10000) return reject(new Error('timeout'));
        setTimeout(check, 50);
      })();
    });
  }

  function swap() {
    var y = window.scrollY;
    var focused = document.activeElement && staticRoot.contains(document.activeElement)
      ? document.activeElement.getAttribute('href') : null;
    staticRoot.remove();
    Array.prototype.forEach.call(document.querySelectorAll('[data-wb-static]'), function (el) { el.remove(); });
    document.body.classList.remove('wb-pending');
    window.dispatchEvent(new Event('resize'));
    if (location.hash && !y) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView();
    } else window.scrollTo(0, y);
    if (focused) {
      var again = document.querySelector('#dc-root a[href="' + focused + '"]');
      if (again) again.focus();
    }
  }
})();
