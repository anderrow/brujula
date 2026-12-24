const test = require('node:test');
const assert = require('node:assert/strict');
const backup = require('../app/src/main/assets/web/private-backup.js');
const folderBackups = require('../docs/web-app/automatic-backups.js');

function environment() {
  const files = new Map([['another-device.json', 'untouched']]);
  let stored, flag;
  const directory = {
    name: 'Test folder', permission: 'granted',
    async queryPermission() { return this.permission; },
    async requestPermission() { return this.permission = 'granted'; },
    async getFileHandle(name) {
      return {
        async createWritable() {
          let next;
          return {
            async write(text) { next = text; },
            async close() { files.set(name, next); },
            async abort() {}
          };
        },
        async getFile() { return new Blob([directory.incomplete ? '' : files.get(name)]); }
      };
    },
    async removeEntry(name) {
      if (directory.readOnly) throw Error('Delete unavailable');
      files.delete(name);
    }
  };
  const platform = {
    crypto, indexedDB: {}, showDirectoryPicker: async () => directory,
    localStorage: {getItem: () => flag, setItem: (_, id) => { flag = id; }, removeItem: () => { flag = undefined; }}
  };
  async function config(action, value) {
    if (action === 'get') return stored;
    stored = value;
  }
  return {platform, create: () => folderBackups(platform, config, () => {}), directory, files, plan: () => stored};
}

test('first write, coalescing, rotation, restart, manual backup and stopping preserve the intended files', async () => {
  const env = environment(), folder = env.create(), recovery = backup.generate();
  assert.equal(folder.status().enabled, false);
  await folder.enable(recovery, 'first');
  assert.equal(env.files.size, 2);
  assert.ok(folder.status().last);
  for (const data of ['second', 'third', 'fourth', 'fifth']) {
    folder.schedule('intermediate');
    folder.schedule(data);
    await folder.flush();
  }
  assert.equal(env.files.get('another-device.json'), 'untouched');
  assert.equal(env.files.size, 4);
  const versions = await Promise.all(env.plan().files.map(file => backup.open(JSON.parse(env.files.get(file)), recovery)));
  assert.deepEqual(versions, ['fifth', 'fourth', 'third']);
  const reopened = env.create();
  const names = [...env.files.keys()];
  await reopened.initialize('fifth');
  await reopened.flush();
  assert.deepEqual([...env.files.keys()], names);
  assert.equal(await backup.open(JSON.parse(await reopened.encrypt('manual')), recovery), 'manual');
  reopened.schedule('pending before reset');
  await reopened.disable();
  reopened.schedule('empty state after reset');
  await reopened.flush();
  assert.deepEqual([...env.files.keys()], names);
  assert.equal(env.plan(), undefined);
  assert.equal(reopened.status().enabled, false);
});

test('lost access and incomplete writes never displace a valid version and failed cleanup is retried', async () => {
  const env = environment(), folder = env.create();
  await folder.enable(backup.generate(), 'first');
  await folder.retry('second');
  await folder.retry('third');
  const previous = env.plan().files;
  const last = folder.status().last;
  env.directory.permission = 'denied';
  folder.schedule('blocked');
  await folder.flush();
  assert.ok(folder.status().failed);
  assert.equal(folder.status().last, last);
  env.directory.incomplete = true;
  await folder.retry('partial');
  assert.ok(folder.status().failed);
  assert.deepEqual(env.plan().files, previous);
  assert.ok(previous.every(file => env.files.has(file)));
  assert.equal(env.files.size, 4, 'only three verified versions and the unrelated file remain');
  assert.equal(folder.status().last, last);
  env.directory.incomplete = false;
  env.directory.readOnly = true;
  await folder.retry('fourth');
  assert.equal(folder.status().failed, false);
  assert.ok(folder.status().cleanupFailed);
  env.directory.readOnly = false;
  await folder.retry('fifth');
  assert.equal(folder.status().cleanupFailed, false);
  assert.equal(env.plan().files.length, 3);
  assert.ok(!env.files.has(previous[2]));
  assert.equal(env.files.size, 4);
});

test('reset does not require folder storage when automatic backups were never enabled', async () => {
  const platform = {crypto, localStorage: {getItem() {}, removeItem() {}}};
  const folder = folderBackups(platform, async () => { throw Error('Storage unavailable'); }, () => {});
  assert.equal(folder.status().supported, false);
  await folder.disable();
  assert.equal(folder.status().enabled, false);
});

test('a stale editor cannot back up over a newer change from another page', async () => {
  const env = environment(), folder = env.create();
  await folder.enable(backup.generate(), 'first');
  folder.schedule('stale draft');
  env.platform.BrujulaWeb = {hasConflict: true};
  await folder.flush();
  assert.equal(env.files.size, 2);
  assert.ok(folder.status().failed);
  await folder.disable();
});

test('a reset during folder setup forgets the pending key without writing an empty backup', async () => {
  const env = environment();
  let stored;
  const started = Promise.withResolvers();
  const finish = Promise.withResolvers();
  const folder = folderBackups(env.platform, async (action, data) => {
    if (action === 'put') {
      started.resolve();
      await finish.promise;
    }
    stored = data;
  }, () => {});
  const activation = folder.enable(backup.generate(), 'before reset');
  await started.promise;
  const stopping = folder.disable();
  finish.resolve();
  await Promise.all([activation, stopping]);
  assert.equal(!!stored, false);
  assert.equal(folder.status().enabled, false);
  assert.equal(env.files.size, 1);
});
