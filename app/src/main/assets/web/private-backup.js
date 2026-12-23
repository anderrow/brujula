(function (root) {
  'use strict';
  const model = root.BrujulaCore || require('./core.js');
  const format = 'brujula-secure-v1';
  const maximumFileBytes = 11_000_000;
  const encoder = new TextEncoder();
  const additionalData = encoder.encode(format);

  function generate() {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('').toUpperCase().match(/.{8}/g).join('-');
  }

  async function importKey(text, purpose) {
    const hex = text.replace(/[\s-]/g, '');
    if (!/^[\da-f]{64}$/i.test(hex)) throw Error('Invalid recovery key');
    const bytes = Uint8Array.from(hex.match(/../g), pair => parseInt(pair, 16));
    try { return await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, [purpose]); }
    finally { bytes.fill(0); }
  }

  // The same layout as CryptoKit's combined sealed box: nonce, ciphertext and tag.
  async function seal(text, key) {
    const data = encoder.encode(text);
    if (data.length > model.maximumBytes) throw Error('Backup too large');
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt({name: 'AES-GCM', iv, additionalData}, key, data);
    const bytes = new Uint8Array(iv.length + encrypted.byteLength);
    bytes.set(iv);
    bytes.set(new Uint8Array(encrypted), iv.length);
    let payload;
    if (bytes.toBase64) payload = bytes.toBase64();
    else {
      const blocks = [];
      for (let i = 0; i < bytes.length; i += 24576) {
        blocks.push(btoa(String.fromCharCode(...bytes.subarray(i, i + 24576))));
      }
      payload = blocks.join('');
    }
    return JSON.stringify({format, payload});
  }

  async function open(file, recovery) {
    if (file?.format !== format || typeof file.payload !== 'string' || file.payload.length > maximumFileBytes) {
      throw Error('Invalid private backup');
    }
    const key = await importKey(recovery, 'decrypt');
    const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(file.payload) :
      Uint8Array.from(atob(file.payload), c => c.charCodeAt(0));
    if (bytes.length < 28 || bytes.length > model.maximumBytes + 28) throw Error('Invalid backup length');
    const plain = await crypto.subtle.decrypt({name: 'AES-GCM', iv: bytes.subarray(0, 12), additionalData},
      key, bytes.subarray(12));
    return new TextDecoder('utf-8', {fatal: true}).decode(plain);
  }

  const api = {format, maximumFileBytes, generate, writer: text => importKey(text, 'encrypt'), seal, open};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BrujulaBackup = api;
})(globalThis);
