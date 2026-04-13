import { describe, it, expect } from 'vitest';
import { sanitize, isValidEmail, clampLength, isNotEmpty, isNumberInRange } from './validation';

describe('sanitize', () => {
  it('strips HTML tags', () => {
    expect(sanitize('<script>alert("xss")</script>hello')).toBe('alert("xss")hello');
  });
  it('preserves surrounding whitespace while stripping tags', () => {
    expect(sanitize('  <b>hello</b>  ')).toBe('  hello  ');
  });
  it('returns empty string for non-strings', () => {
    expect(sanitize(null)).toBe('');
    expect(sanitize(undefined)).toBe('');
    expect(sanitize(123)).toBe('');
  });
});

describe('isValidEmail', () => {
  it('accepts valid emails', () => {
    expect(isValidEmail('test@example.com')).toBe(true);
    expect(isValidEmail('user.name@domain.co')).toBe(true);
  });
  it('rejects invalid emails', () => {
    expect(isValidEmail('')).toBe(false);
    expect(isValidEmail('notanemail')).toBe(false);
    expect(isValidEmail('@domain.com')).toBe(false);
    expect(isValidEmail('user@')).toBe(false);
  });
});

describe('clampLength', () => {
  it('clamps long strings', () => {
    expect(clampLength('abcdef', 3)).toBe('abc');
  });
  it('keeps short strings unchanged', () => {
    expect(clampLength('hi', 500)).toBe('hi');
  });
  it('returns empty string for non-strings', () => {
    expect(clampLength(null)).toBe('');
  });
});

describe('isNotEmpty', () => {
  it('returns true for non-empty strings', () => {
    expect(isNotEmpty('hello')).toBe(true);
  });
  it('returns false for empty/whitespace', () => {
    expect(isNotEmpty('')).toBe(false);
    expect(isNotEmpty('   ')).toBe(false);
  });
});

describe('isNumberInRange', () => {
  it('validates numbers in range', () => {
    expect(isNumberInRange(5, 1, 10)).toBe(true);
    expect(isNumberInRange(0, 1, 10)).toBe(false);
    expect(isNumberInRange(11, 1, 10)).toBe(false);
  });
  it('rejects non-numbers', () => {
    expect(isNumberInRange('abc', 1, 10)).toBe(false);
  });
});
