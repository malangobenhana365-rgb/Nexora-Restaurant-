(() => {
  const promptBox = document.getElementById('install-prompt');
  const installButton = document.getElementById('install-now');
  const laterButton = document.getElementById('install-later');
  const help = document.getElementById('install-help');
  if (!promptBox || !installButton || !laterButton) return;
  let installEvent = null;
  let deferredShow = false;
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const seen = () => { try { return localStorage.getItem('nexora_install_prompt_seen') === '1'; } catch { return false; } };
  const markSeen = () => { try { localStorage.setItem('nexora_install_prompt_seen', '1'); } catch {} };
  const show = () => { if (!isStandalone() && !seen()) promptBox.hidden = false; };
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); installEvent = event;
    if (deferredShow) show();
  });
  window.addEventListener('appinstalled', () => { markSeen(); promptBox.hidden = true; installEvent = null; });
  installButton.addEventListener('click', async () => {
    if (installEvent) {
      installEvent.prompt();
      const result = await installEvent.userChoice;
      if (result?.outcome === 'accepted') { markSeen(); promptBox.hidden = true; }
      installEvent = null;
    } else {
      help.hidden = false;
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const description = document.getElementById('install-description');
      description.textContent = ios ? 'Sur iPhone ou iPad, ouvrez cette page dans Safari, touchez le bouton Partager, puis choisissez « Sur l’écran d’accueil » et confirmez.' : 'Sur Android, ouvrez le menu ⋮ de Chrome puis choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ». Sur ordinateur, utilisez l’icône Installer dans la barre d’adresse si elle est proposée.';
      help.textContent = ios ? 'Safari : Partager ↗ → Sur l’écran d’accueil → Ajouter.' : 'Chrome Android : menu ⋮ → Installer l’application / Ajouter à l’écran d’accueil. Le site doit être ouvert en HTTPS.';
      installButton.textContent = 'Compris';
      installButton.onclick = () => { markSeen(); promptBox.hidden = true; };
    }
  });
  laterButton.addEventListener('click', () => { markSeen(); promptBox.hidden = true; });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(error => console.warn('Service worker indisponible:', error)));
  }
  if (!isStandalone() && !seen()) {
    if (document.readyState === 'complete') { deferredShow = true; show(); }
    else window.addEventListener('load', () => { deferredShow = true; show(); }, { once: true });
  }
})();
