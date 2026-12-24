async page => {
  const url = new URL(page.url());
  if (!['localhost', '127.0.0.1'].includes(url.hostname)) throw Error('Open the local web app first');
  const results = [];
  const check = (v, message) => { if (!v) throw Error(message); results.push(message); };
  for (const locale of ['es-ES','en-US']) {
    const context = await page.context().browser().newContext({locale, viewport: {width: 390, height: 844}});
    const app = await context.newPage();
    app.setDefaultTimeout(5000);
    const errors = [];
    app.on('pageerror', e => errors.push(e.name));
    try {
      await app.addInitScript(() => {
        window.recognizers = [];
        window.support = 'unavailable';
        window.SpeechRecognition = class {
          get processLocally() { return this.local; }
          set processLocally(value) { this.local = value; }
          static async available(options) {
            window.checkedLocal = options.processLocally && options.langs[0] === navigator.language;
            return window.support;
          }
          start() { window.recognizers.push(this); this.onstart(); }
          abort() { this.aborted = true; this.onend(); }
          stop() { this.stopped = true; }
        };
        window.transcript = (index, transcript) => {
          const result = [{transcript}];
          result.isFinal = true;
          window.recognizers[index].onresult({results: [result], resultIndex: 0});
        };
      });
      await app.goto(url.href);
      const click = id => app.locator(id).click();
      await click('[data-tab=notes]');
      await click('[data-note=health]');
      const note = app.locator('#area-note');
      const available = await note.boundingBox();
      check(available.height >= 550 && await note.evaluate(n => n === document.activeElement),
        locale + ' opens a full-height focused note from Notes');
      await app.setViewportSize({width: 390, height: 345});
      await app.waitForFunction(() => document.getElementById('sheet').clientHeight <= visualViewport.height + 1);
      const reduced = await note.boundingBox();
      check(reduced.height >= 140 && reduced.y + reduced.height <= 345,
        locale + ' preserves a usable editing area above the keyboard');
      await note.fill('A long walk.');
      await click('#dictate');
      check(await app.evaluate(() => window.checkedLocal && window.recognizers.length === 0),
        locale + ' only probes local recognition and never starts a remote recognizer');
      check((await app.innerText('#voice-status')).includes(locale === 'es-ES' ? 'dictado local' : 'On-device dictation'),
        locale + ' gives localized fallback guidance');
      await app.evaluate(() => { window.support = 'available'; });
      await note.evaluate(n => n.setSelectionRange(2, 6));
      await click('#dictate');
      check(await app.evaluate(() => window.recognizers[0].processLocally && window.recognizers[0].lang === navigator.language),
        locale + ' requires on-device recognition in the selected language');
      await click('#dictate');
      await app.evaluate(() => window.transcript(0, 'quiet'));
      check(await note.inputValue() === 'A quiet walk.' && await note.evaluate(n => n.selectionStart) === 7,
        locale + ' inserts at the selected range and keeps the caret in place');
      await click('#dictate');
      await note.fill('A new thought');
      await app.evaluate(() => window.transcript(1, 'stale result'));
      check(await note.inputValue() === 'A new thought', locale + ' typing cancels a late voice result');
      await click('#dictate');
      await click('#next-area');
      await app.evaluate(() => window.transcript(2, 'late'));
      check(await note.inputValue() === '', locale + ' switching areas cancels dictation');
      await click('#previous-area');
      await note.fill('a'.repeat(19_999));
      const prevented = await note.evaluate(n => {
        n.setSelectionRange(n.value.length, n.value.length);
        const paste = new Event('paste', {bubbles: true, cancelable: true});
        Object.defineProperty(paste, 'clipboardData', {value: {getData: () => 'too many characters'}});
        return !n.dispatchEvent(paste);
      });
      check(prevented && (await note.inputValue()).length === 19_999 && await app.locator('.sheet-toast').isVisible(),
        locale + ' warns before a paste would be silently cut off');
      await note.fill('a'.repeat(20_000));
      const afterComposition = await note.evaluate(n => {
        n.setSelectionRange(100, 100);
        const edit = {bubbles: true, isComposing: true, inputType: 'insertCompositionText', data: 'b'};
        n.dispatchEvent(new InputEvent('beforeinput', edit));
        n.setRangeText('b', 100, 100, 'end');
        n.dispatchEvent(new InputEvent('input', edit));
        return [n.value === 'a'.repeat(20_000), n.selectionStart, document.querySelector('#note-save-error').hidden];
      });
      check(afterComposition[0] && afterComposition[1] === 100 && afterComposition[2],
        locale + ' mobile composition past the limit preserves the note, caret and saved status');
      const warning = await app.locator('.sheet-toast').boundingBox();
      const field = await note.boundingBox();
      check(warning && warning.y >= field.y + field.height - 1,
        locale + ' the length warning stays below the text instead of covering the last line');
      await note.evaluate(n => n.setSelectionRange(n.value.length, n.value.length));
      await click('#dictate');
      await app.evaluate(() => window.transcript(3, 'extra words'));
      check((await note.inputValue()).length === 20_000 && (await app.innerText('#voice-status')).includes('extra words'),
        locale + ' overflow leaves the whole note untouched and shows the transcript for copying');
      await click('#dictate');
      await app.evaluate(() => window.recognizers[4].onerror({error:'not-allowed'}));
      check((await app.innerText('#voice-status')).includes(locale === 'es-ES' ? 'permiso' : 'microphone access'),
        locale + ' explains denied microphone access');
      await app.reload();
      await click('[data-tab=notes]');
      await click('[data-note=health]');
      check(await note.inputValue() === 'a'.repeat(20_000), locale + ' the full note survives a reload');
      check(!errors.length, locale + ' no uncaught writing errors');
    } finally { await context.close(); }
  }
  return results;
}
