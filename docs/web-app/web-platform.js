(() => {
  'use strict';

  const backupFile = document.getElementById('backup-file');
  const maximumBackupBytes = window.BrujulaBackup.maximumFileBytes;
  const stateKey = 'brujula-state-v1';
  let owned = false, conflicted = false, exiting = false, baseline = '', release;
  const ready = new Promise(resolve => {
    if (!navigator.locks) { resolve(false); return; }
    navigator.locks.request('brujula-reflection-editor', {ifAvailable: true}, async lock => {
      if (!lock || exiting) { resolve(false); return; }
      baseline = localStorage.getItem(stateKey) || ''; owned = true; resolve(true);
      await new Promise(done => { release = done; });
      owned = false;
    }).catch(() => resolve(false));
  });
  window.addEventListener('pagehide', () => { exiting = true; owned = false; release?.(); });
  window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
  window.addEventListener('storage', event => {
    if ((event.key === stateKey || event.key === null) && (event.newValue || '') !== baseline) {
      conflicted = true; window.dispatchEvent(new Event('brujula-storage-conflict'));
    }
  });

  window.BrujulaWeb = {
    ready,
    auto: window.BrujulaFolder,
    get hasConflict() { return conflicted; },
    writeState(data) {
      if (!owned || conflicted || exiting || (localStorage.getItem(stateKey) || '') !== baseline) {
        conflicted = true;
        throw Error('This page cannot safely replace the stored reflections. Export your edits, close other pages and reload.');
      }
      localStorage.setItem(stateKey, data); baseline = data;
    },
    privacySummary: {"en":"Scores, notes, and check-ins are saved in your browser on this device.","es":"Las puntuaciones, notas y evaluaciones se guardan en el navegador de este dispositivo."},
    setUpdateAllowed(allowed) {
      canRefresh = allowed;
      update.hidden = !canRefresh || !updateReady;
    },
    clearCopy: {"en":"This deletes the scores, notes, and check-ins saved by this copy of the web app. Export a backup first if you want to keep them.","es":"Se borrarán las puntuaciones, notas y evaluaciones guardadas en esta aplicación web. Exporta antes una copia si quieres conservarlas."},
    exportBackup(data, recovery = false) {
      const url = URL.createObjectURL(new Blob([data], {type: 'application/json'}));
      const link = document.createElement('a');
      link.href = url;
      link.download = recovery ? 'brujula-recovery-copy.json' : 'brujula-backup.json';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },

    importBackup() {
      backupFile.click();
    }
  };

  backupFile.addEventListener('change', async () => {
    const [file] = backupFile.files;
    backupFile.value = '';
    if (!file) return;
    if (file.size > maximumBackupBytes) {
      window.nativeNotice('invalidBackup');
      return;
    }
    try {
      window.restoreBackup(await file.text());
    } catch (_) {
      window.nativeNotice('importFailed');
    }
  });

  const offlineButton = document.getElementById('offline-access');
  const help = document.getElementById('offline-help');
  const retry = document.getElementById('retry-offline');
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const interfaceCopy = {
    en: {
      preparing: 'Preparing…', ready: 'Offline ready', failed: 'Setup failed',
      update: 'A new version is ready.', refresh: 'Refresh', later: 'Later',
      title: 'Offline access', retry: 'Try again',
      ios: 'In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add.',
      android: 'To install Brújula, open your browser menu and choose Add to Home screen or Install app, if available.',
      desktop: 'If your browser offers an install button in the address bar or menu, you can use it to open Brújula as an app.',
      readyInfo: 'Open the app once without an internet connection to check that it works offline. Clearing browser data can erase your notes. Keep a backup in Settings.',
      preparingInfo: 'Stay connected while Brújula saves the files it needs to open offline.',
      failedInfo: 'Offline access is unavailable. Check your connection and try again before closing Brújula.'
    },
    es: {
      preparing: 'Preparando…', ready: 'Lista sin conexión', failed: 'Error al preparar',
      update: 'Hay una nueva versión disponible.', refresh: 'Actualizar', later: 'Más tarde',
      title: 'Acceso sin conexión', retry: 'Volver a intentar',
      ios: 'En Safari, toca Compartir y luego Añadir a pantalla de inicio. Si aparece Abrir como app web, activa la opción y toca Añadir.',
      android: 'Para instalar Brújula, abre el menú del navegador y elige Añadir a pantalla de inicio o Instalar aplicación, si está disponible.',
      desktop: 'Si el navegador ofrece la opción de instalar Brújula en la barra de direcciones o en el menú, puedes usarla para abrirla como aplicación.',
      readyInfo: 'Abre la app una vez sin internet para comprobar que funciona. Si borras los datos del navegador, puedes perder tus notas. Haz una copia desde Ajustes.',
      preparingInfo: 'Mantén la conexión mientras Brújula guarda los archivos que necesita para abrirse sin internet.',
      failedInfo: 'El acceso sin conexión no está disponible. Comprueba tu conexión y vuelve a intentarlo antes de cerrar Brújula.'
    }
  };
  let interfaceLocale = document.documentElement.lang === 'es' ? 'es' : 'en';
  let offlineState = 'preparing';

  const update = document.getElementById('web-update');
  const apply = document.getElementById('apply-update');
  const defer = document.getElementById('defer-update');
  let canRefresh = false, updateReady = false;
  defer.onclick = () => { updateReady = false; update.hidden = true; };
  apply.onclick = async () => {
    if (!canRefresh || !updateReady) return;
    apply.disabled = true;
    try {
      await window.BrujulaWeb.auto.flush();
      if (canRefresh && updateReady && !exiting && !conflicted) location.reload();
    } finally { apply.disabled = false; }
  };
  if ('serviceWorker' in navigator) {
    let controlled = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (controlled && navigator.serviceWorker.controller) {
        updateReady = true;
        update.hidden = !canRefresh;
      }
      controlled = !!navigator.serviceWorker.controller;
    });
    // Installed apps can stay open for days without another navigation.
    let checked = Date.now();
    async function checkForUpdate() {
      if (document.hidden || !navigator.onLine || Date.now() - checked < 3600000) return;
      checked = Date.now();
      try { await (await navigator.serviceWorker.ready).update(); }
      catch (_) { /* Keep using the offline copy. */ }
    }
    document.addEventListener('visibilitychange', checkForUpdate);
    window.addEventListener('online', checkForUpdate);
    setInterval(checkForUpdate, 86400000);
  }

  function showHelp(visible) {
    help.hidden = !visible;
    offlineButton.setAttribute('aria-expanded', String(visible));
  }
  function localizeInterface() {
    const copy = interfaceCopy[interfaceLocale];
    document.getElementById('update-message').textContent = copy.update;
    apply.textContent = copy.refresh;
    defer.textContent = copy.later;
    offlineButton.hidden = false;
    offlineButton.dataset.status = offlineState;
    offlineButton.querySelector('.offline-status').textContent = copy[offlineState];
    document.getElementById('offline-title').textContent = copy.title;
    const steps = document.getElementById('install-steps');
    steps.hidden = installed;
    steps.textContent = ios ? copy.ios : /Android/.test(navigator.userAgent) ? copy.android : copy.desktop;
    document.getElementById('offline-info').textContent = copy[offlineState + 'Info'];
    retry.textContent = copy.retry;
    retry.hidden = offlineState !== 'failed';
  }
  offlineButton.onclick = () => showHelp(help.hidden);
  retry.onclick = prepareOffline;
  window.addEventListener('brujula-locale', event => {
    interfaceLocale = event.detail;
    localizeInterface();
  });
  async function prepareOffline() {
    offlineState = 'preparing';
    localizeInterface();
    let timer;
    try {
      if (!('serviceWorker' in navigator)) throw Error('Unavailable');
      const registration = navigator.serviceWorker.register('service-worker.js').then(() => navigator.serviceWorker.ready);
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error('Not ready')), 20000);
      });
      await Promise.race([registration, timeout]);
      offlineState = 'ready';
    } catch (_) {
      offlineState = 'failed';
      showHelp(true);
    } finally {
      clearTimeout(timer);
      localizeInterface();
    }
  }
  prepareOffline();
})();
