// Shared code for the SiSu web portal. No cookies, no tracking, no data stored in the browser.
// Everything the server returns is written with textContent, never as HTML.
(function () {
  'use strict';
  const cfg = window.SISU_PORTAL || {};
  const $ = (id) => document.getElementById(id);

  // Header and footer, so every page stays in step.
  const pages = [['index.html', 'Home'], ['certificate.html', 'Certificate check'], ['checkin.html', 'Event check'],
    ['delete-account.html', 'Delete account'], ['help.html', 'Help'], ['privacy.html', 'Privacy']];
  const here = location.pathname.split('/').pop() || 'index.html';
  const el = (tag, props, kids) => {
    const n = Object.assign(document.createElement(tag), props || {});
    (kids || []).forEach((k) => n.append(k));
    return n;
  };
  const nav = el('nav', { ariaLabel: 'Portal pages' });
  pages.slice(1).forEach(([href, label]) => {
    const a = el('a', { href, textContent: label });
    if (href === here) a.setAttribute('aria-current', 'page');
    nav.append(a);
  });
  document.body.prepend(el('header', {}, [el('div', { className: 'in' }, [el('a', { className: 'brand', href: 'index.html', textContent: cfg.appName || 'SiSu' }), nav])]));
  document.body.append(el('footer', {}, [cfg.appName || 'SiSu', ' · ', el('a', { href: 'help.html', textContent: 'Help' }), ' · ', el('a', { href: 'privacy.html', textContent: 'Terms & Privacy' })]));

  // text/plain keeps this a "simple" cross-origin request, so the browser sends no preflight.
  async function post(body) {
    const r = await fetch(cfg.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body), referrerPolicy: 'no-referrer' });
    return r.json();
  }

  // Settings a super admin manages in the app (reCAPTCHA site key, maintenance notice). Loaded once per page.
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

  // Google reCAPTCHA v3, loaded only when a super admin has switched it on.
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
  async function captchaFields(action) {
    const rc = (await publicConfig()).recaptcha || {};
    if (!rc.mode || rc.mode === 'off' || !rc.siteKeyWeb) return {};
    try {
      await loadCaptcha(rc.siteKeyWeb);
      return { captcha: await window.grecaptcha.execute(rc.siteKeyWeb, { action }), captchaKey: rc.siteKeyWeb };
    } catch (_) { return {}; }
  }

  function show(box, kind, text) {
    box.className = 'msg ' + kind;
    box.textContent = text;
    box.hidden = false;
  }

  // Calls one public action and returns its data, or shows the error in `box` and returns null.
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

  const day = (iso) => {
    if (!iso) return '';
    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso + 'T12:00:00' : iso);
    return isNaN(d) ? iso : d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  };

  window.Sisu = { $, cfg, call, show, rows, day, publicConfig };
})();
