(function (root) {
  'use strict';
  const categories = [
    { id: 'health', es: 'Salud', en: 'Health', color: '#427F69' },
    { id: 'work', es: 'Trabajo', en: 'Work', color: '#608FA3' },
    { id: 'finances', es: 'Finanzas', en: 'Finances', color: '#B38A45' },
    { id: 'family', es: 'Familia', en: 'Family', color: '#C48469' },
    { id: 'friends', es: 'Amistades', en: 'Friends', color: '#9B8AAD' },
    { id: 'partner', es: 'Pareja', en: 'Partner', color: '#B56F80' },
    { id: 'leisure', es: 'Ocio', en: 'Leisure', color: '#6F9B8E' },
    { id: 'growth', es: 'Crecimiento', en: 'Growth', color: '#8C9755' }
  ];
  const clone = value => JSON.parse(JSON.stringify(value));
  const maximumBytes = 8_000_000;
  const maximumNoteLength = 20_000;
  const byteLength = text => new TextEncoder().encode(text).length;
  function serialize(state) {
    if (!validate(state)) throw new Error('Invalid reflection data');
    const text = JSON.stringify(state);
    if (byteLength(text) > maximumBytes) throw new Error('This data exceeds the 8 MB backup limit. Export preserved data before starting fresh.');
    return text;
  }
  function id() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); }
  function initial() {
    const draft = { scores: {}, notes: {} };
    categories.forEach(c => { draft.scores[c.id] = null; draft.notes[c.id] = ''; });
    return { version: 2, locale: 'es', draft, history: [] };
  }
  function average(scores) {
    const values = categories.map(c => scores[c.id]).filter(Number.isInteger);
    return values.length ? values.reduce((a,b) => a+b,0) / values.length : null;
  }
  function complete(entry) { return categories.every(c => Number.isInteger(entry.scores[c.id])); }
  function dictatedEdit(text, start, end, transcript) {
    const words = transcript.trim();
    if (!words) return null;
    const before = text.slice(0, start);
    const after = text.slice(end);
    const leading = before && !/[\s(¿¡“]$/.test(before) && !/^[.,;:!?)]/.test(words) ? ' ' : '';
    const trailing = after && !/^[\s.,;:!?)]/.test(after) ? ' ' : '';
    const prefix = before + leading + words + trailing;
    if (prefix.length + after.length > maximumNoteLength) return null;
    return {text: prefix + after, caret: prefix.length};
  }
  function validEntry(entry, allowUnanswered = false) {
    if (!entry || !entry.scores || !entry.notes) return false;
    return categories.every(c => {
      const score = entry.scores[c.id];
      const validScore = (allowUnanswered && score === null) ||
        (Number.isInteger(score) && score >= 0 && score <= 10);
      return validScore && typeof entry.notes[c.id] === 'string' && entry.notes[c.id].length <= maximumNoteLength;
    });
  }
  function validate(state) {
    if (!state || state.version !== 2 || !['es', 'en'].includes(state.locale) || !validEntry(state.draft, true) || !Array.isArray(state.history) || state.history.length > 5000) return false;
    const ids = new Set();
    return state.history.every(entry => {
      if (!validEntry(entry) || typeof entry.id !== 'string' || !entry.id || ids.has(entry.id) || typeof entry.at !== 'string' || !Number.isFinite(Date.parse(entry.at)) || typeof entry.title !== 'string' || entry.title.length > 80) return false;
      ids.add(entry.id); return true;
    });
  }
  function migrate(state) {
    const candidate = clone(state);
    if (candidate?.version === 1) candidate.version = 2;
    if (!validate(candidate)) throw new Error('Invalid stored state');
    return candidate;
  }
  function snapshot(state, title) {
    if (!validEntry(state.draft)) throw new Error('Complete all eight scores first');
    if (state.history.length >= 5000) throw new Error('History limit reached');
    return { id: id(), at: new Date().toISOString(), title: title.trim().slice(0, 80), ...clone(state.draft) };
  }
  function points(scores, cx = 180, cy = 168, radius = 113) {
    return categories.map((c, index) => {
      const angle = -Math.PI / 2 + index * Math.PI / 4;
      const r = radius * scores[c.id] / 10;
      return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
    });
  }
  const api = { categories, clone, initial, average, validate, migrate, complete, snapshot, points, maximumBytes,
    byteLength, serialize, maximumNoteLength, dictatedEdit };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BrujulaCore = api;
})(typeof window === 'undefined' ? globalThis : window);
