const crypto = require('crypto');
const config = require('../config');

const algorithm = 'aes-256-gcm';

function getKey() {
  if (!config.encryptionKey) {
    return null;
  }
  return crypto.createHash('sha256').update(config.encryptionKey).digest();
}

function encryptJson(obj) {
  const key = getKey();
  if (!key) {
    throw new Error('ENCRYPTION_KEY_REQUIRED');
  }
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  const payload = Buffer.from(JSON.stringify(obj), 'utf8');
  const encrypted = Buffer.concat([cipher.update(payload), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64');
}

function decryptJson(encoded) {
  const key = getKey();
  if (!key) {
    throw new Error('ENCRYPTION_KEY_REQUIRED');
  }
  const raw = Buffer.from(encoded, 'base64');
  const iv = raw.subarray(0, 12);
  const tag = raw.subarray(12, 28);
  const data = raw.subarray(28);
  const decipher = crypto.createDecipheriv(algorithm, key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
  return JSON.parse(decrypted.toString('utf8'));
}

function maskSecrets(configObj, secretFields) {
  if (!configObj) return configObj;
  const masked = { ...configObj };
  for (const field of secretFields) {
    if (masked[field]) {
      const value = String(masked[field]);
      masked[field] = `****${value.slice(-4)}`;
    }
  }
  return masked;
}

module.exports = { encryptJson, decryptJson, maskSecrets };
