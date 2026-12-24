async page => {
  const checks = [];
  const check = (condition, message) => { if (!condition) throw Error(message); checks.push(message); };
  const url = new URL(page.url());
  if (!['localhost', '127.0.0.1'].includes(url.hostname)) throw Error('Open the local web app first');
  const browser = page.context().browser();
  const canChooseFolder = await page.evaluate(() => typeof window.showDirectoryPicker === 'function');
  for (const locale of ['es-ES', 'en-US']) {
    const context = await browser.newContext({locale, viewport: {width: 320, height: 568}});
    const app = await context.newPage();
    app.setDefaultTimeout(4500);
    const errors = [];
    app.on('pageerror', e => errors.push(e.name));
    try {
      if (!canChooseFolder) {
        await app.goto(url.href);
        await app.click('#settings');
        check(await app.locator('#auto-backup').isHidden() && await app.locator('#export').isEnabled(),
          locale + ' offers manual backups when the browser lacks a folder picker');
        check((await app.innerText('#backup-status')).includes(locale === 'es-ES' ? 'copia cifrada' : 'encrypted backup'),
          locale + ' explains folder limitations');
        check(!errors.length, locale + ' has no errors without folder support');
        continue;
      }
      // Chrome's origin-private filesystem exercises real directory handles without touching a user's folders.
      await app.addInitScript(() => {
        window.showDirectoryPicker = () => navigator.storage.getDirectory();
      });
      await app.goto(url.href);
      const click = selector => app.locator(selector).click();
      const text = '🌱'.repeat(10_000);
      const readNote = () => app.evaluate(() => JSON.parse(localStorage.getItem('brujula-state-v1')).draft.notes.health);
      await click('[data-tab=notes]');
      await click('[data-note=health]');
      await app.fill('#area-note', text);
      await click('#done');
      await click('#settings');
      await click('#auto-backup');
      check(await app.locator('#key-continue').isDisabled(), locale + ' requires key acknowledgement');
      check(await app.locator('#sheet').evaluate(s => s.scrollWidth <= s.clientWidth + 1), locale + ' fits on a narrow screen');
      await app.evaluate(() => { window.testKey = document.querySelector('.recovery-key').textContent; });
      await click('#key-saved');
      await click('#key-continue');
      await app.waitForFunction(() => window.BrujulaFolder.status().last && document.querySelector('#backup-status'));
      const fileCount = () => app.evaluate(async () => {
        let n = 0;
        for await (const name of (await navigator.storage.getDirectory()).keys()) if (name.startsWith('brujula-')) n++;
        return n;
      });
      check(await fileCount() === 1, locale + ' writes immediately after activation');
      await click('[data-close]');
      await app.evaluate(async () => {
        const directory = await navigator.storage.getDirectory();
        const prototype = Object.getPrototypeOf(directory);
        const original = prototype.queryPermission;
        prototype.queryPermission = async () => 'denied';
        try {
          window.BrujulaFolder.schedule(localStorage.getItem('brujula-state-v1'));
          await window.BrujulaFolder.flush();
        } finally { prototype.queryPermission = original; }
      });
      check(await app.locator('#settings').getAttribute('aria-description') && await fileCount() === 1,
        locale + ' shows a backup warning outside Settings when folder access is lost');
      await app.evaluate(async () => {
        window.BrujulaFolder.schedule(localStorage.getItem('brujula-state-v1'));
        await window.BrujulaFolder.flush();
      });
      check(!await app.locator('#settings').getAttribute('aria-description') && await fileCount() === 1,
        locale + ' clears the warning after access returns without duplicating an unchanged backup');
      await click('#settings');
      await app.evaluate(() => { window.BrujulaWeb.exportBackup = data => { window.testFile = data; }; });
      await click('#export');
      await app.waitForFunction(() => !!window.testFile);
      check(await app.evaluate(() => !window.testFile.includes('🌱') && !JSON.stringify(localStorage).includes(window.testKey)),
        locale + ' keeps the recovery key out of local storage and the note out of the encrypted file');
      await click('[data-close]');
      await click('[data-note=health]');
      await app.fill('#area-note', 'A later draft');
      await click('#done');
      await app.evaluate(() => window.BrujulaFolder.flush());
      check(await fileCount() === 2, locale + ' saves the changed note');
      await app.evaluate(() => window.restoreBackup(window.testFile));
      await app.fill('#key-input', 'invalid');
      await click('#key-unlock');
      await app.locator('#key-error').waitFor();
      check(await readNote() === 'A later draft', locale + ' rejects a wrong key without replacing notes');
      await app.evaluate(() => { document.querySelector('#key-input').value = window.testKey; });
      await click('#key-unlock');
      await app.locator('#confirm').waitFor();
      check(await readNote() === 'A later draft', locale + ' waits for confirmation');
      await click('#confirm');
      check(await readNote() === text, locale + ' restores 20,000 characters with the original recovery key');
      await app.evaluate(() => window.BrujulaFolder.flush());
      await app.reload();
      await app.waitForFunction(() => window.BrujulaFolder.status().last);
      await click('[data-tab=notes]');
      await click('[data-note=health]');
      await app.fill('#area-note', 'Another draft');
      await click('#done');
      await app.evaluate(() => window.BrujulaFolder.flush());
      check(await fileCount() === 3 && !await app.evaluate(() => window.BrujulaFolder.status().failed),
        locale + ' resumes with a non-extractable stored key and rotates to three files');
      await click('#settings');
      await click('#clear-data');
      await click('#confirm');
      await app.reload();
      await app.locator('[data-area=health]').waitFor();
      check(await readNote() === '' && await fileCount() === 3 && !await app.evaluate(() => window.BrujulaFolder.status().enabled),
        locale + ' clearing data leaves all external versions intact and disables future writes');
      await app.evaluate(() => {
        const previous = window.BrujulaCore.initial();
        previous.version = 1;
        previous.draft.notes.health = 'Legacy reflection';
        window.restoreBackup(JSON.stringify(previous));
      });
      await click('#confirm');
      check(await readNote() === 'Legacy reflection' && await app.getAttribute('html', 'lang') === locale.slice(0, 2),
        locale + ' imports older files and keeps the selected interface language');
      check(!errors.length, locale + ' has no uncaught errors');
    } finally { await context.close(); }
  }
  const sender = await browser.newContext({locale: 'es-ES', acceptDownloads: true});
  const receiver = await browser.newContext({locale: 'en-US'});
  try {
    const app = await sender.newPage();
    const other = await receiver.newPage();
    app.setDefaultTimeout(5000);
    other.setDefaultTimeout(5000);
    await app.addInitScript(() => {
      window.showDirectoryPicker = undefined;
      Object.defineProperty(window, 'indexedDB', {get() { throw new DOMException('Unavailable', 'SecurityError'); }});
    });
    await app.goto(url.href);
    await app.click('[data-tab=notes]');
    await app.click('[data-note=health]');
    await app.fill('#area-note', 'An independent manual copy.');
    await app.click('#done');
    await app.click('#settings');
    check(await app.locator('#auto-backup').isHidden() && await app.locator('#export').isEnabled(),
      'A browser without folder storage offers manual encrypted backups');
    await app.click('#export');
    const recovery = await app.locator('.recovery-key').textContent();
    await app.check('#key-saved');
    const download = app.waitForEvent('download');
    await app.click('#key-continue');
    const file = await download;
    check(file.suggestedFilename() === 'brujula-backup.json', 'The manual backup downloads as a portable file');
    await other.goto(url.href);
    await other.click('#settings');
    const chooser = other.waitForEvent('filechooser');
    await other.click('#import');
    await (await chooser).setFiles(await file.path());
    await other.locator('#key-input').waitFor({timeout: 10000});
    await other.evaluate(key => { document.querySelector('#key-input').value = key; }, recovery);
    await other.click('#key-unlock');
    await other.click('#confirm');
    await other.reload();
    await other.locator('[data-area=health]').waitFor();
    check(await other.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('brujula-state-v1'));
      return state.draft.notes.health === 'An independent manual copy.' && state.locale === 'en' &&
        !window.BrujulaFolder.status().enabled;
    }), 'A fresh browser restores the downloaded file with the key, keeping its language and folder preferences');
    await app.click('#clear-data');
    await app.click('#confirm');
    check(await app.evaluate(() => JSON.parse(localStorage.getItem('brujula-state-v1')).draft.notes.health === ''),
      'Clearing data without folder storage still works');
  } finally { await sender.close(); await receiver.close(); }
  return checks;
}
