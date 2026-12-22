/* Laceia install pill v3 — approved shape 2026-12-22, uninstall fix prepared
   2026-12-22 night. Shows only when the browser offers installation
   (beforeinstallprompt), or on iOS Safari (manual Add to Home Screen).
   Never in standalone mode or when an installed related app is detected.
   No permanent 'installed' flag is stored: if the visitor uninstalls,
   the pill can return (subject to the browser offering install again).
   Closing or declining snoozes for 1 day (Rifat's choice). */
(function () {
  'use strict';
  var SNOOZE_KEY = 'laceia-install-snooze-until';
  var OLD_INSTALLED_KEY = 'laceia-installed';
  var installedThisSession = false;
  var SNOOZE_DAYS = 1;
  var deferredPrompt = null;
  var pill = null;

  function store(key, value) {
    try {
      if (value === undefined) return window.localStorage.getItem(key);
      window.localStorage.setItem(key, value);
    } catch (e) { return null; }
  }

  function removeKey(key) {
    try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ }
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
    if (pill || installedThisSession || isStandalone() || isSnoozed()) return;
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
            installedThisSession = true;
            hide();
          } else {
            snooze(SNOOZE_DAYS);
          }
        }).catch(function () { snooze(SNOOZE_DAYS); });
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

  /* Clear the old permanent flag so visitors who installed and later
     uninstalled are not blocked forever. */
  removeKey(OLD_INSTALLED_KEY);

  if (isStandalone()) {
    return;
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferredPrompt = event;
    window.setTimeout(show, 1200);
  });

  window.addEventListener('appinstalled', function () {
    installedThisSession = true;
    deferredPrompt = null;
    hide();
  });

  if (window.navigator.getInstalledRelatedApps) {
    window.navigator.getInstalledRelatedApps().then(function (apps) {
      if (apps && apps.length) {
        installedThisSession = true;
        hide();
      }
    }).catch(function () { /* not supported everywhere */ });
  }

  /* iOS Safari never fires beforeinstallprompt — offer manual instructions. */
  if (isIOSSafari() && !isSnoozed()) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        window.setTimeout(show, 1600);
      });
    } else {
      window.setTimeout(show, 1600);
    }
  }
})();
