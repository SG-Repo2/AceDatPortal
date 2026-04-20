/**
 * Password hashing helpers kept provider-local to preserve auth semantics.
 */
const PBKDF2_ITERATIONS = 100000;

function arrayBufferToHex(buffer) {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function hexToArrayBuffer(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let index = 0; index < hex.length; index += 2) {
    bytes[index / 2] = parseInt(hex.substring(index, index + 2), 16);
  }
  return bytes.buffer;
}

async function hashPasswordPBKDF2(password, existingSalt) {
  const encoder = new TextEncoder();
  const salt = existingSalt
    ? new Uint8Array(hexToArrayBuffer(existingSalt))
    : crypto.getRandomValues(new Uint8Array(16));

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const hashBuffer = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    256,
  );

  return {
    hash: arrayBufferToHex(hashBuffer),
    salt: arrayBufferToHex(salt.buffer),
  };
}

async function hashPasswordLegacy(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + 'acethedat-salt-2026');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return arrayBufferToHex(hashBuffer);
}

export async function verifyPassword(password, storedPassword) {
  if (storedPassword === password) return true;

  if (storedPassword?.startsWith('pbkdf2:')) {
    const [, salt, hash] = storedPassword.split(':');
    const result = await hashPasswordPBKDF2(password, salt);
    return result.hash === hash;
  }

  const legacyHash = await hashPasswordLegacy(password);
  return storedPassword === legacyHash;
}

export async function hashPasswordForStorage(password) {
  const { hash, salt } = await hashPasswordPBKDF2(password);
  return `pbkdf2:${salt}:${hash}`;
}
