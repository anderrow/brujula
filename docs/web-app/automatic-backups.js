(function (root) {
  'use strict';
  const backup = root.BrujulaBackup || require('../../app/src/main/assets/web/private-backup.js');
  const flag = 'brujula-backup-folder';

  // IndexedDB can keep both the directory handle and a non-extractable CryptoKey.
  function configuration(operation, value) {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open('brujula-backups', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('settings');
      open.onerror = open.onblocked = () => reject(Error('Backup storage unavailable'));
      open.onsuccess = () => {
        const db = open.result;
        try {
          const transaction = db.transaction('settings', operation === 'get' ? 'readonly' : 'readwrite');
          const store = transaction.objectStore('settings');
          const request = operation === 'put' ? store.put(value, 'folder') : store[operation]('folder');
          transaction.oncomplete = () => resolve(request.result);
          transaction.onabort = () => reject(Error('Could not save backup settings'));
        } catch (error) {
          // A browser can offer a picker but reject a directory handle or key in IndexedDB.
          reject(error);
        } finally { db.close(); }
      };
    });
  }

  function folderBackups(platform, config, notify) {
    const access = {mode: 'readwrite'};
    let supported = false;
    try { supported = !!(platform.showDirectoryPicker && platform.indexedDB && platform.crypto?.subtle); }
    catch (_) { /* A storage policy can block access to IndexedDB. */ }
    let plan, timer, pending, running = false, failed = false, generation = 0, initializing = false;
    // A reset must finish after any pending write of the folder and key.
    let updates = Promise.resolve();
    function save(value) {
      const next = updates.then(() => value ? config('put', value) : config('delete'));
      updates = next.catch(() => {});
      return next;
    }
    const active = () => platform.localStorage.getItem(flag);
    const status = () => ({
      supported, enabled: !!plan || !!active(), busy: initializing || running,
      failed: failed || !!(plan && platform.BrujulaWeb?.hasConflict),
      last: plan?.last, folder: plan?.directory.name, cleanupFailed: plan?.files.length > 3
    });

    async function initialize(data) {
      if (!active()) return;
      const token = generation;
      initializing = true;
      try {
        const saved = await config('get');
        if (generation !== token) return;
        if (!supported || !saved || saved.id !== active()) throw Error('Folder unavailable');
        plan = saved;
        schedule(pending ?? data);
      } catch (_) { if (generation === token) failed = true; }
      finally { if (generation === token) initializing = false; notify(); }
    }

    async function enable(recovery, data) {
      if (platform.BrujulaWeb?.hasConflict) throw Error('Stale editor');
      const token = ++generation;
      const directory = await platform.showDirectoryPicker({mode: 'readwrite', id: 'brujula'});
      const key = await backup.writer(recovery);
      const next = {directory, key, id: crypto.randomUUID(), files: []};
      if (token !== generation) return;
      initializing = true;
      try {
        await save(next);
        if (token !== generation) return;
        try { platform.localStorage.setItem(flag, next.id); }
        catch (error) { await save(); throw error; }
        plan = next;
      } finally { if (generation === token) initializing = false; }
      await run(pending ?? data, true);
    }

    function disable() {
      const configured = plan || active() || initializing;
      platform.localStorage.removeItem(flag);
      ++generation;
      initializing = false;
      clearTimeout(timer);
      pending = plan = undefined;
      failed = false;
      notify();
      return configured ? save() : Promise.resolve();
    }

    function schedule(data) {
      if (!plan && !initializing) return;
      pending = data;
      clearTimeout(timer);
      if (plan) timer = setTimeout(flush, 2500);
    }

    function flush() {
      if (plan && pending && !running) return run(pending);
    }

    async function retry(data) {
      if (!plan) return initialize(data);
      try {
        if (await plan.directory.requestPermission(access) !== 'granted') throw Error('Permission required');
        await run(data, true);
      } catch (_) { failed = true; notify(); }
    }

    async function run(data, force = false) {
      const target = plan;
      const current = () => target && target === plan && !platform.BrujulaWeb?.hasConflict && active() === target.id;
      if (!current()) return;
      if (running) { pending = data; return; }
      clearTimeout(timer);
      pending = undefined;
      running = true;
      notify();
      try {
        const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
        const digest = btoa(String.fromCharCode(...new Uint8Array(hash)));
        if (!current()) return;
        if (await target.directory.queryPermission(access) !== 'granted') throw Error('Permission required');
        if (!force && target.digest === digest && target.files.length <= 3) { failed = false; return; }
        if (force || target.digest !== digest) {
          const content = await backup.seal(data, target.key);
          const name = 'brujula-' + target.id + '-' + Date.now() + '-' + crypto.randomUUID().slice(0, 8) + '.json';
          if (!current()) return;
          const file = await target.directory.getFileHandle(name, {create: true});
          let stream;
          try {
            stream = await file.createWritable();
            await stream.write(content);
            if (!current()) throw Error('Backup cancelled');
            await stream.close();
            const saved = await file.getFile();
            if (saved.size !== content.length || await saved.text() !== content) throw Error('Incomplete backup');
          } catch (error) {
            await stream?.abort().catch(() => {});
            await target.directory.removeEntry(name).catch(() => {});
            throw error;
          }
          if (!current()) return;
          const updated = {...target, digest, last: Date.now(), files: [name, ...target.files]};
          await save(updated);
          Object.assign(target, updated);
        }
        // Only rotate files recorded after verified writes by this installation.
        if (target.files.length > 3) {
          const keep = target.files.slice(0, 3);
          for (const old of target.files.slice(3)) {
            if (!current()) return;
            if (!old.startsWith('brujula-' + target.id + '-')) continue;
            try { await target.directory.removeEntry(old); }
            catch (error) { if (error.name !== 'NotFoundError') keep.push(old); }
          }
          if (!current()) return;
          await save({...target, files: keep});
          target.files = keep;
        }
        failed = false;
      } catch (_) { if (current()) failed = true; }
      finally {
        running = false;
        notify();
        if (pending && plan) schedule(pending);
      }
    }

    return {status, initialize, enable, disable, retry, schedule, flush,
      async encrypt(data) {
        if (!plan) throw Error('Backup key unavailable');
        return backup.seal(data, plan.key);
      }};
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = folderBackups;
  else root.BrujulaFolder = folderBackups(root, configuration, () => root.backupStatusChanged?.());
})(globalThis);
