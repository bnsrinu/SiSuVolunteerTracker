// reCAPTCHA for the website app. sisuCaptcha(siteKey, action) gives the token for one action (sign-in, registration,
// password change); the script from Google is loaded on first use only. A file, not inline, for the Content-Security-Policy.
(function () {
  var ready = null;
  window.sisuCaptcha = function (siteKey, action) {
    ready = ready || new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://www.google.com/recaptcha/api.js?render=' + encodeURIComponent(siteKey);
      s.async = true;
      s.onload = function () { window.grecaptcha.ready(resolve); };
      s.onerror = reject;
      document.head.appendChild(s);
    });
    return ready.then(function () { return window.grecaptcha.execute(siteKey, { action: action }); });
  };
})();
