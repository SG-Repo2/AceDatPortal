// Simple sanitizer - strips HTML tags to prevent XSS
export function sanitize(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/<[^>]*>/g, '').trim();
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
