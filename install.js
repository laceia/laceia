/* Laceia install pill v2 — approved 2026-12-22.
   Shows only when the browser offers installation (beforeinstallprompt),
   or on iOS Safari (manual Add to Home Screen). Never in standalone/installed
   mode. Close snoozes for 7 days. */
(function () {
  'use strict';
  var SNOOZE_KEY = 'laceia-install-snooze-until';
  var INSTALLED_KEY = 'laceia-installed';
  var SNOOZE_DAYS = 7;
  var deferredPrompt = null;
  var pill = null;

  function store(key, value) {
    try {
      if (value === undefined) return window.localStorage.getItem(key);
      window.localStorage.setItem(key, value);
    } catch (e) { return null; }
  }

  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
  }

  function isSnoozed() {
    var until = parseInt(store(SNOOZE_KEY) || '0', 10);
    return until > Date.now();
  }

  function isIOS() {
    var ua = window.navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) ||
      (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  }

  function isIOSSafari() {
    var ua = window.navigator.userAgent || '';
    return isIOS() && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  }

  function basePath() {
    var script = document.currentScript;
    if (script && script.src) return script.src.replace(/[^/]*$/, '');
    return '';
  }

  function hide() {
    if (pill && pill.parentNode) pill.parentNode.removeChild(pill);
    pill = null;
  }

  function snooze(days) {
    store(SNOOZE_KEY, String(Date.now() + days * 24 * 60 * 60 * 1000));
    hide();
  }

  function show() {
    if (pill || isStandalone() || isSnoozed() || store(INSTALLED_KEY) === '1') return;
    if (!document.body) return;

    pill = document.createElement('div');
    pill.className = 'laceia-install-pill';
    pill.setAttribute('role', 'dialog');
    pill.setAttribute('aria-label', 'Install Laceia');

    var icon = document.createElement('img');
    icon.className = 'laceia-install-icon';
    icon.src = basePath() + 'icon-v3-192.png';
    icon.alt = '';
    icon.width = 52;
    icon.height = 52;

    var text = document.createElement('div');
    text.className = 'laceia-install-text';
    var title = document.createElement('strong');
    title.textContent = 'Install Laceia';
    var sub = document.createElement('span');
    sub.textContent = 'On your home screen';
    text.appendChild(title);
    text.appendChild(sub);

    var installBtn = document.createElement('button');
    installBtn.type = 'button';
    installBtn.className = 'laceia-install-btn';
    installBtn.textContent = 'Install';
    installBtn.addEventListener('click', function () {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function (choice) {
          deferredPrompt = null;
          if (choice && choice.outcome === 'accepted') {
            store(INSTALLED_KEY, '1');
            hide();
          } else {
            snooze(3);
          }
        }).catch(function () { snooze(3); });
      } else if (isIOSSafari()) {
        sub.textContent = 'Tap Share, then “Add to Home Screen”';
        installBtn.textContent = 'Got it';
        installBtn.onclick = function () { snooze(SNOOZE_DAYS); };
      }
    });

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'laceia-install-close';
    closeBtn.setAttribute('aria-label', 'Close install reminder');
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', function () { snooze(SNOOZE_DAYS); });

    pill.appendChild(icon);
    pill.appendChild(text);
    pill.appendChild(installBtn);
    pill.appendChild(closeBtn);
    document.body.appendChild(pill);
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        if (pill) pill.classList.add('is-visible');
      });
    });
  }

  if (isStandalone()) {
    store(INSTALLED_KEY, '1');
    return;
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferredPrompt = event;
    window.setTimeout(show, 1200);
  });

  window.addEventListener('appinstalled', function () {
    store(INSTALLED_KEY, '1');
    deferredPrompt = null;
    hide();
  });

  if (window.navigator.getInstalledRelatedApps) {
    window.navigator.getInstalledRelatedApps().then(function (apps) {
      if (apps && apps.length) {
        store(INSTALLED_KEY, '1');
        hide();
      }
    }).catch(function () { /* not supported everywhere */ });
  }

  /* iOS Safari never fires beforeinstallprompt — offer manual instructions. */
  if (isIOSSafari() && !isSnoozed() && store(INSTALLED_KEY) !== '1') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        window.setTimeout(show, 1600);
      });
    } else {
      window.setTimeout(show, 1600);
    }
  }
})();
