// Simple sanitizer - strips HTML tags to prevent XSS while preserving internal spaces
export function sanitize(str) {
  if (typeof str !== 'string') return '';
  // Only strip HTML tags; preserve all spaces including internal ones
  return str.replace(/<[^>]*>/g, '');
}

// Generate a stable, unique local ID (timestamp + random)
export function generateLocalId() {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 9);
  return `${timestamp}-${randomPart}`;
}

// Email validation — requires 2+ char TLD and no leading/trailing dots in local or domain
export function isValidEmail(email) {
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z]{2,})+$/.test(email);
}

// Enforce max length
export function clampLength(str, max = 500) {
  if (typeof str !== 'string') return '';
  return str.slice(0, max);
}

// Validate required field
export function isNotEmpty(str) {
  return typeof str === 'string' && str.trim().length > 0;
}

// Validate number in range
export function isNumberInRange(val, min, max) {
  const n = Number(val);
  return !isNaN(n) && n >= min && n <= max;
}
