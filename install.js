(() => {
  'use strict';
  const promptBox = document.getElementById('install-prompt');
  const installButton = document.getElementById('install-now');
  const status = document.getElementById('install-status');
  if (!promptBox || !installButton || !status) return;

  let installEvent = null;
  let promptUsed = false;
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const hide = () => { promptBox.hidden = true; };
  const show = () => { if (!standalone()) promptBox.hidden = false; };

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installEvent = event;
    if (!promptUsed && !standalone()) show();
  });

  window.addEventListener('appinstalled', () => {
    promptUsed = true;
    installEvent = null;
    hide();
  });

  async function installNexora() {
    if (standalone()) {
      hide();
      return;
    }
    if (!installEvent) {
      status.hidden = false;
      status.textContent = 'L’installation NEXORA n’est pas proposée par cette adresse ou ce navigateur. Le site doit être publié en HTTPS et reconnu comme application installable.';
      if (!promptBox.hidden) show();
      else if (typeof window.note === 'function') window.note(status.textContent, true);
      return;
    }
    const event = installEvent;
    installEvent = null;
    try {
      await event.prompt();
      const choice = await event.userChoice;
      if (choice && choice.outcome === 'accepted') {
        promptUsed = true;
        hide();
      } else {
        status.hidden = false;
        status.textContent = 'Installation non confirmée. Vous pourrez réessayer lorsque le navigateur proposera de nouveau l’installation.';
        hide();
      }
    } catch (error) {
      console.warn('Installation NEXORA impossible :', error);
      status.hidden = false;
      status.textContent = 'Le navigateur n’a pas pu lancer l’installation NEXORA.';
      hide();
    }
  }

  installButton.addEventListener('click', installNexora);
  window.nexoraInstall = installNexora;

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' })
        .catch(error => console.warn('Service worker NEXORA indisponible :', error));
    }, { once: true });
  }

  if (standalone()) hide();
})();
