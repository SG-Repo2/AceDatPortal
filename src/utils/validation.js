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

// Email validation
export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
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
