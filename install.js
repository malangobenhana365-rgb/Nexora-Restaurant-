(() => {
  'use strict';
  const promptBox = document.getElementById('install-prompt');
  const installButton = document.getElementById('install-now');
  const laterButton = document.getElementById('install-later');
  const help = document.getElementById('install-help');
  const description = document.getElementById('install-description');
  if (!promptBox || !installButton || !laterButton || !help || !description) return;

  let installEvent = null;
  let deferredShow = false;
  let pageReady = document.readyState === 'complete';
  let manualHelpShown = false;
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const seen = () => { try { return localStorage.getItem('nexora_install_prompt_seen') === '1'; } catch { return false; } };
  const markSeen = () => { try { localStorage.setItem('nexora_install_prompt_seen', '1'); } catch {} };
  const show = () => { if (!isStandalone() && !seen()) promptBox.hidden = false; };

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installEvent = event;
    if (pageReady || deferredShow) show();
  });
  window.addEventListener('appinstalled', () => {
    markSeen();
    promptBox.hidden = true;
    installEvent = null;
  });

  installButton.addEventListener('click', async () => {
    if (manualHelpShown) {
      markSeen();
      promptBox.hidden = true;
      return;
    }
    if (installEvent) {
      const event = installEvent;
      installEvent = null;
      try {
        await event.prompt();
        const result = await event.userChoice;
        if (result?.outcome === 'accepted') {
          markSeen();
          promptBox.hidden = true;
        }
      } catch (error) {
        console.warn('Installation PWA non disponible :', error);
        showManualHelp();
      }
      return;
    }
    showManualHelp();
  });

  function showManualHelp() {
    manualHelpShown = true;
    help.hidden = false;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isAndroid = /android/i.test(navigator.userAgent);
    if (ios) {
      description.textContent = 'Sur iPhone ou iPad, ouvrez cette page dans Safari, touchez Partager, puis « Sur l’écran d’accueil » et confirmez.';
      help.textContent = 'Safari : Partager ↗ → Sur l’écran d’accueil → Ajouter.';
    } else if (isAndroid) {
      description.textContent = 'Sur Android, ouvrez cette page dans Chrome. Dans le menu ⋮, choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ». ';
      help.textContent = 'Chrome Android : menu ⋮ → Installer l’application / Ajouter à l’écran d’accueil. L’installation nécessite une connexion HTTPS.';
    } else {
      description.textContent = 'Sur ordinateur, utilisez l’icône Installer dans la barre d’adresse ou le menu du navigateur si cette option est proposée.';
      help.textContent = 'L’option dépend du navigateur utilisé. Le site doit être sécurisé (HTTPS) et son service worker doit être actif.';
    }
    installButton.textContent = 'Compris';
  }

  laterButton.addEventListener('click', () => {
    markSeen();
    promptBox.hidden = true;
  });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' })
        .catch(error => console.warn('Service worker indisponible :', error));
    }, { once: true });
  }

  if (!isStandalone() && !seen()) {
    if (document.readyState === 'complete') {
      deferredShow = true;
      show();
    } else {
      window.addEventListener('load', () => {
        pageReady = true;
        deferredShow = true;
        show();
      }, { once: true });
    }
  }
})();
