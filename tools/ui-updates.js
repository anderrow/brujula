async (root) => {
  const origin = new URL(root.url());
  if (!['localhost', '127.0.0.1'].includes(origin.hostname)) throw Error('Open the local project server first');
  const checks = [];
  const check = (value, label) => { if (!value) throw Error(label); checks.push(label); };
  for (const locale of ['es', 'en']) {
    const context = await root.context().browser().newContext({locale, viewport: {width: 350, height: 780}});
    try {
      const android = await context.newPage();
      android.setDefaultTimeout(5000);
      await android.addInitScript(() => {
        let saved = '';
        const updates = {enabled: false, canNotify: false, scheduled: false};
        window.BrujulaNative = {
          read: () => saved,
          write: value => { saved = value; return true; },
          readReminders: () => '{"enabled":false}',
          readUpdates: () => JSON.stringify(updates),
          configureUpdates: (enabled, language) => {
            if (language !== document.documentElement.lang) throw Error('Unexpected alert language');
            if (!enabled || updates.canNotify) updates.scheduled = updates.enabled = enabled;
            window.updateAlertsResult(updates.enabled === enabled);
          },
          notificationSettings: () => { updates.canNotify = true; window.reminderRefresh(); }
        };
      });
      await android.goto(new URL('/app/src/main/assets/web/', origin).href);
      await android.locator('#settings').click();
      const toggle = android.locator('#updates-enabled');
      const es = locale === 'es';
      check(!await toggle.isChecked() && (await android.locator('#updates-info').innerText()).includes('GitHub'),
        locale + ' explains the optional check before opt-in');
      await toggle.click();
      check(!await toggle.isChecked() && await android.locator('#updates-settings').isVisible(),
        locale + ' denied notifications do not grant consent');
      await android.locator('#updates-settings').click();
      await toggle.click();
      check(await toggle.isChecked() && await android.locator('#updates-settings').isHidden(),
        locale + ' settings recover after permission is granted');
      await toggle.click();
      check(!await toggle.isChecked(), locale + ' checks can be stopped');
      await android.close();

      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      await page.goto(new URL('/docs/web-app/', origin).href);
      await page.waitForFunction(() => navigator.serviceWorker.controller);
      const banner = page.locator('#web-update');
      check(await banner.count() === 1 && await banner.isHidden(), locale + ' no alert on first install');
      const replaceWorker = () => page.evaluate(async () => {
        const changed = new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(true), {once:true}));
        const current = navigator.serviceWorker.controller.scriptURL;
        await navigator.serviceWorker.register(current.includes('?') ? 'service-worker.js' : 'service-worker.js?test-update');
        await Promise.race([changed, new Promise((_, reject) => setTimeout(() => reject(Error('Worker did not activate')), 6000))]);
      });
      await page.locator('[data-tab=notes]').click();
      await page.locator('[data-note=health]').click();
      const note = page.locator('#area-note');
      await note.fill('Keep this reflection');
      await replaceWorker();
      check(await banner.isHidden() && await note.inputValue() === 'Keep this reflection'
        && await note.evaluate(n => n === document.activeElement), locale + ' activation does not interrupt writing');
      await page.locator('#done').click();
      await banner.waitFor({state:'visible'});
      check(await page.locator('#apply-update').innerText() === (es ? 'Actualizar' : 'Refresh')
        && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), locale + ' the update fits on a narrow phone');
      await page.locator('#defer-update').click();
      check(await banner.isHidden(), locale + ' the user can defer');
      await replaceWorker();
      await banner.waitFor({state:'visible'});
      await Promise.all([page.waitForEvent('load'), page.locator('#apply-update').click()]);
      await page.locator('[data-tab=notes]').click();
      await page.locator('[data-note=health]').click();
      check(await note.inputValue() === 'Keep this reflection', locale + ' explicit refresh retains the note');
      await page.evaluate(() => {
        window.BrujulaWeb.writeState = () => { throw Error('Storage unavailable'); };
      });
      await note.fill('Unsaved text');
      await replaceWorker();
      await page.locator('#done').click();
      check(await banner.isHidden() && await page.locator('#save-status').isVisible(),
        locale + ' unsaved work prevents the refresh prompt');
    } finally { await context.close(); }
  }
  return checks;
}
