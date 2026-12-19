// =====================================================================================================================
// FILE: portal/assets/portal.js
// PURPOSE: code shared by all public web pages: header and footer, the call to the server, reCAPTCHA,
//   and small helpers. Loaded after config.js; offers its functions to the pages as window.Sisu.
// SECURITY NOTES: the pages hold no sign-in and no key. They can call only the server's public actions,
//   which are rate-limited on the server like every other request.
// =====================================================================================================================
// Shared code for the SiSu web portal. No cookies of its own and no tracking. The only thing kept in the browser is
// the visitor's cookie choice (localStorage 'sisuCookieChoice'); Google reCAPTCHA, which may set Google cookies, is
// loaded only after "Accept all" or after the visitor allows it for one form.
// Everything the server returns is written with textContent, never as HTML.
(function () {
  'use strict';
  // cfg: the settings from config.js. $(id): shorthand to find an element.
  const cfg = window.SISU_PORTAL || {};
  const $ = (id) => document.getElementById(id);

  // Header and footer, so every page stays in step.
  // pages: file name and label of each page. here: the page now open.
  const pages = [['index.html', 'Home'], ['certificate.html', 'Certificate check'], ['checkin.html', 'Event check'],
    ['delete-account.html', 'Delete account'], ['help.html', 'Help'], ['privacy.html', 'Privacy']];
  const here = location.pathname.split('/').pop() || 'index.html';
  // el(tag, props, kids): creates an element with properties and children (never from an HTML string).
  const el = (tag, props, kids) => {
    const n = Object.assign(document.createElement(tag), props || {});
    (kids || []).forEach((k) => n.append(k));
    return n;
  };
  // nav: links to all pages except Home; the current one is marked for screen readers.
  const nav = el('nav', { ariaLabel: 'Portal pages' });
  pages.slice(1).forEach(([href, label]) => {
    const a = el('a', { href, textContent: label });
    if (href === here) a.setAttribute('aria-current', 'page');
    nav.append(a);
  });
  document.body.prepend(el('header', {}, [el('div', { className: 'in' }, [el('a', { className: 'brand', href: 'index.html', textContent: cfg.appName || 'SiSu' }), nav])]));
  const cookieLink = el('a', { href: '#', textContent: 'Cookie settings' });
  document.body.append(el('footer', {}, [cfg.appName || 'SiSu', ' · ', el('a', { href: 'help.html', textContent: 'Help' }), ' · ', el('a', { href: 'privacy.html', textContent: 'Terms & Privacy' }), ' · ', cookieLink]));

  // Cookie choice, EU style: "Reject optional" and "Accept all" are equal buttons, nothing optional runs before
  // a choice, and the choice can be changed from the footer at any time. Stored as {choice, at}.
  const CHOICE_KEY = 'sisuCookieChoice';
  function cookieChoice() {
    try { return (JSON.parse(localStorage.getItem(CHOICE_KEY) || '{}').choice) || ''; } catch (_) { return ''; }
  }
  function cookieBanner() {
    if ($('cookie-banner')) return;
    const save = (choice) => () => {
      try { localStorage.setItem(CHOICE_KEY, JSON.stringify({ choice, at: new Date().toISOString() })); } catch (_) {}
      box.remove();
    };
    const box = el('section', { id: 'cookie-banner', className: 'cookie', ariaLabel: 'Cookie choice' }, [
      el('b', { textContent: 'Cookies and browser storage' }),
      el('p', { textContent: 'SiSu uses no advertising or tracking cookies. With your consent, forms such as account deletion use Google reCAPTCHA to stop automated abuse, which may set Google cookies. If you reject it, you are asked again before a form needs it. ' }, [el('a', { href: 'privacy.html#cookies', textContent: 'Cookie Policy' })]),
      el('div', { className: 'cookie-buttons' }, [
        el('button', { type: 'button', textContent: 'Reject optional', onclick: save('necessary') }),
        el('button', { type: 'button', textContent: 'Accept all', onclick: save('all') }),
      ]),
    ]);
    document.body.append(box);
  }
  cookieLink.addEventListener('click', (e) => { e.preventDefault(); cookieBanner(); });
  if (!cookieChoice()) cookieBanner();

  // text/plain keeps this a "simple" cross-origin request, so the browser sends no preflight.
  // post(body): sends one request to the server and returns the parsed answer. No referrer is sent.
  async function post(body) {
    const r = await fetch(cfg.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body), referrerPolicy: 'no-referrer' });
    return r.json();
  }

  // Settings managed in the app (reCAPTCHA site key, maintenance notice). Loaded once per page.
  // settings: the public configuration once loaded (null before).
  let settings = null;
  async function publicConfig() {
    if (!settings) {
      try {
        const r = await post({ action: 'publicConfig' });
        settings = r.ok ? r.data : {};
      } catch (_) { settings = {}; }
    }
    return settings;
  }

  // Google reCAPTCHA v3, loaded only when it is switched on in the app's configuration.
  // captchaReady: the promise of the loading reCAPTCHA script, so it is loaded once only.
  let captchaReady = null;
  function loadCaptcha(siteKey) {
    captchaReady = captchaReady || new Promise((resolve, reject) => {
      const s = el('script', { src: 'https://www.google.com/recaptcha/api.js?render=' + encodeURIComponent(siteKey), async: true });
      s.onload = () => window.grecaptcha.ready(resolve);
      s.onerror = reject;
      document.head.append(s);
    });
    return captchaReady;
  }
  // captchaFields(action): the reCAPTCHA token to add to a request, or nothing when it is off or fails
  // (the server then decides, by its own mode, whether to accept the request).
  async function captchaFields(action) {
    const rc = (await publicConfig()).recaptcha || {};
    if (!rc.mode || rc.mode === 'off' || !rc.siteKeyWeb) return {};
    // After "Reject optional", Google's script is loaded only when the visitor allows it for this form.
    if (cookieChoice() !== 'all' && !window.confirm('This form uses Google reCAPTCHA to stop automated abuse. It may set Google cookies in this browser. Allow it this time?')) return {};
    try {
      await loadCaptcha(rc.siteKeyWeb);
      return { captcha: await window.grecaptcha.execute(rc.siteKeyWeb, { action }), captchaKey: rc.siteKeyWeb };
    } catch (_) { return {}; }
  }

  // show(box, kind, text): shows a message; kind is the CSS class, for example 'err'.
  function show(box, kind, text) {
    box.className = 'msg ' + kind;
    box.textContent = text;
    box.hidden = false;
  }

  // Calls one public action and returns its data, or shows the error in `box` and returns null.
  // Only the deletion request carries a reCAPTCHA token.
  async function call(action, fields, box, button) {
    if (button) button.disabled = true;
    box.hidden = true;
    try {
      const r = await post({ action, ...fields, ...(action === 'deletionRequest' ? await captchaFields(action) : {}) });
      if (r.ok) return r.data;
      show(box, 'err', r.error || 'Something went wrong. Please try again.');
    } catch (_) {
      show(box, 'err', 'Could not reach SiSu. Check your connection and try again.');
    } finally {
      if (button) button.disabled = false;
    }
    return null;
  }

  // Fills a <dl> with label/value rows.
  function rows(dl, pairs) {
    dl.replaceChildren();
    pairs.forEach(([k, v]) => { if (v !== '' && v != null) dl.append(el('dt', { textContent: k }), el('dd', { textContent: String(v) })); });
  }

  // day(iso): a date for display in the visitor's own language. A plain date gets noon as time, so
  // that the time zone cannot shift it to the day before.
  const day = (iso) => {
    if (!iso) return '';
    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso + 'T12:00:00' : iso);
    return isNaN(d) ? iso : d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  };

  // What the pages may use.
  window.Sisu = { $, cfg, call, show, rows, day, publicConfig };
})();
