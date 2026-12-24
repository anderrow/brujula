const fs = require('node:fs');
const assert = require('node:assert/strict');
const model = require('../../app/src/main/assets/web/core.js');
const file = process.argv[2];

// Use a deterministic, synthetic test key to verify Web Crypto and CryptoKit interoperability.
const secure = require('../../app/src/main/assets/web/private-backup.js');
const key = Buffer.from(Array.from({length: 32}, (_, i) => i)).toString('hex');

async function main() {
  if (process.argv[3] === '--verify-return') {
    const read = async suffix => model.migrate(JSON.parse(await secure.open(JSON.parse(fs.readFileSync(file + suffix, 'utf8')), key)));
    const expected = await read('.encrypted');
    expected.locale = 'en';
    expected.draft.notes.work = 'Added on iPhone';
    const returned = await read('.iphone');
    assert.deepEqual(returned, expected);
    console.log('The shared web and Android reader restored the encrypted iPhone file.');
    return;
  }
  const state = model.initial();
  for (const area of model.categories) state.draft.scores[area.id] = area.id === 'health' ? 0 : 6;
  state.draft.notes.health = 'Walk by the canal.';
  state.history.push(model.snapshot(state, 'A check-in'));
  fs.writeFileSync(file, JSON.stringify({...state, version: 1}));
  state.draft.notes.health = '🌱'.repeat(10_000);
  fs.writeFileSync(file + '.encrypted', await secure.seal(model.serialize(state), await secure.writer(key)));
}

main().catch(error => { console.error(error.name); process.exitCode = 1; });
