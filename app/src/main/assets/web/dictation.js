/* The app only starts recognizers that can require local processing. */
(() => {
  'use strict';
  let sequence = 0;

  function keyboardHint(t) {
    if (/iPad|iPhone|iPod|Android/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return t('voiceKeyboard');
    if (/Win/.test(navigator.platform)) return t('voiceWindows');
    if (/Mac/.test(navigator.platform)) return t('voiceMac');
    return t('voiceSystem');
  }

  window.bindDictation = function (note, button, status, locale, t) {
    const native = window.BrujulaNative;
    const label = button.querySelector('span');
    const language = navigator.language?.toLowerCase().startsWith(locale + '-')
      ? navigator.language : (locale === 'es' ? 'es-ES' : 'en-US');
    let active = null;
    let timer;

    function display(message) {
      status.textContent = message;
      status.hidden = !message;
    }

    function finish(message = '') {
      const session = active;
      active = null;
      clearTimeout(timer);
      if (session?.recognizer) {
        try { session.recognizer.abort(); } catch (_) { /* Already stopped. */ }
      }
      if (session && native) native.cancelDictation?.(session.id);
      label.textContent = t('dictate');
      button.setAttribute('aria-pressed', 'false');
      button.disabled = false;
      display(message);
    }

    function receive(id, event, transcript = '') {
      if (!active || active.id !== id || !note.isConnected) return;
      if (event === 'listening') {
        label.textContent = t('stopDictation');
        display(t('listening'));
        return;
      }
      if (event === 'cancelled') { finish(); return; }
      if (event !== 'final' || !transcript.trim()) {
        const problem = event === 'denied' ? 'voiceDenied' : event === 'unavailable' ? 'voiceUnavailable' : 'voiceEmpty';
        finish(t(problem) + ' ' + keyboardHint(t));
        note.focus({preventScroll: true});
        return;
      }
      const edit = window.BrujulaCore.dictatedEdit(note.value, active.start, active.end, transcript);
      finish();
      note.focus({preventScroll: true});
      if (!edit) {
        display(t('voiceTooLong') + ' ' + transcript);
        return;
      }
      note.value = edit.text;
      note.setSelectionRange(edit.caret, edit.caret);
      note.dispatchEvent(new Event('input', {bubbles: true}));
    }

    async function begin(session) {
      if (native) {
        if (native.startDictation) native.startDictation(session.id, language);
        else receive(session.id, 'unavailable');
        return;
      }
      const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Recognition?.available || !('processLocally' in Recognition.prototype)) {
        receive(session.id, 'unavailable');
        return;
      }
      const support = await Recognition.available({langs: [language], processLocally: true});
      if (active !== session) return;
      if (support !== 'available') { receive(session.id, 'unavailable'); return; }
      const recognizer = new Recognition();
      recognizer.lang = language;
      recognizer.processLocally = true;
      if (recognizer.processLocally !== true) { receive(session.id, 'unavailable'); return; }
      session.recognizer = recognizer;
      recognizer.onstart = () => receive(session.id, 'listening');
      recognizer.onresult = event => {
        const result = event.results[event.resultIndex];
        if (result?.isFinal) receive(session.id, 'final', result[0].transcript);
      };
      recognizer.onerror = event => {
        const denied = event.error === 'not-allowed' || event.error === 'audio-capture';
        receive(session.id, denied ? 'denied' : event.error === 'no-speech' ? 'empty' : 'unavailable');
      };
      recognizer.onend = () => receive(session.id, 'empty');
      recognizer.start();
    }

    button.onclick = () => {
      if (active) {
        const session = active;
        if (!native && !session.recognizer) { finish(); return; }
        clearTimeout(timer);
        timer = setTimeout(() => receive(session.id, 'empty'), 8000);
        button.disabled = true;
        display(t('voiceFinishing'));
        try {
          if (native) native.stopDictation(session.id);
          else session.recognizer.stop();
        } catch (_) { receive(session.id, 'unavailable'); }
        return;
      }
      const session = {id: ++sequence, start: note.selectionStart, end: note.selectionEnd};
      active = session;
      label.textContent = t('stopDictation');
      button.setAttribute('aria-pressed', 'true');
      display(t('voiceStarting'));
      timer = setTimeout(() => receive(session.id, 'empty'), 90000);
      begin(session).catch(() => receive(session.id, 'unavailable'));
    };
    const cancelOnHide = () => { if (document.hidden && active) finish(); };
    const cancelOnEdit = () => { if (active) finish(); else display(''); };
    document.addEventListener('visibilitychange', cancelOnHide);
    note.addEventListener('input', cancelOnEdit);
    window.onDictation = receive;
    return () => {
      finish();
      document.removeEventListener('visibilitychange', cancelOnHide);
      note.removeEventListener('input', cancelOnEdit);
      delete window.onDictation;
    };
  };
})();
