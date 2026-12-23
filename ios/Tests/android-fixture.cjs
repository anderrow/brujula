const fs = require('node:fs');
const model = require('../../app/src/main/assets/web/core.js');
const state = model.initial();
for (const area of model.categories) state.draft.scores[area.id] = area.id === 'health' ? 0 : 6;
state.draft.notes.health = 'Walk by the canal.';
state.history.push(model.snapshot(state, 'A check-in'));
state.version = 1;
fs.writeFileSync(process.argv[2], JSON.stringify(state));

// Use a deterministic, synthetic test key to verify Web Crypto and CryptoKit interoperability.
const secure = require('../../app/src/main/assets/web/private-backup.js');
const key = Buffer.from(Array.from({length: 32}, (_, i) => i)).toString('hex');
state.version = 2;
state.draft.notes.health = '🌱'.repeat(10_000);
secure.writer(key).then(writer => secure.seal(model.serialize(state), writer))
  .then(file => fs.writeFileSync(process.argv[2] + '.encrypted', file))
  .catch(() => { process.exitCode = 1; });
