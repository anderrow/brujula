const test = require('node:test');
const assert = require('node:assert/strict');
const backup = require('../app/src/main/assets/web/private-backup.js');
const model = require('../app/src/main/assets/web/core.js');

test('private backups preserve the full wheel, history and long Unicode notes across devices', async () => {
  const state = model.initial();
  for (const [index, area] of model.categories.entries()) state.draft.scores[area.id] = index;
  state.draft.notes.health = '🌱'.repeat(10_000);
  state.history.push(model.snapshot(state, 'A quiet day'));
  state.draft.notes.health = 'A private draft';
  const original = model.serialize(state);
  const recovery = backup.generate();
  assert.match(recovery, /^(?:[A-F0-9]{8}-){7}[A-F0-9]{8}$/);
  const key = await backup.writer(recovery);
  assert.equal(key.extractable, false);
  assert.deepEqual(key.usages, ['encrypt']);
  const first = await backup.seal(original, key);
  const second = await backup.seal(original, key);
  assert.notEqual(first, second);
  for (const secret of [recovery, 'A quiet day', 'A private draft', 'health']) assert.ok(!first.includes(secret));
  const decoded = await backup.open(JSON.parse(first), recovery.toLowerCase().replaceAll('-', ' \n'));
  assert.deepEqual(JSON.parse(decoded), state);
});

test('wrong keys, corrupted files, unexpected versions and oversized files fail before restore', async () => {
  const recovery = backup.generate();
  const key = await backup.writer(recovery);
  const file = JSON.parse(await backup.seal(model.serialize(model.initial()), key));
  await assert.rejects(backup.open(file, backup.generate()));
  await assert.rejects(backup.open(file, recovery.slice(1)));
  await assert.rejects(backup.open({...file, format: 'unknown'}, recovery));
  await assert.rejects(backup.open({...file, payload: 'not valid!'}, recovery));
  const bytes = Buffer.from(file.payload, 'base64');
  bytes[12] ^= 1;
  await assert.rejects(backup.open({...file, payload: bytes.toString('base64')}, recovery));
  await assert.rejects(backup.seal('a'.repeat(model.maximumBytes + 1), key));
  const full = await backup.seal('a'.repeat(model.maximumBytes), key);
  assert.ok(full.length < backup.maximumFileBytes);
  assert.equal((await backup.open(JSON.parse(full), recovery)).length, model.maximumBytes);
});
