import { describe, it, expect } from 'vitest';
import { isSensitiveField } from '../src/privacy';

describe('isSensitiveField Heuristic', () => {
  it('should identify password fields as sensitive', () => {
    expect(isSensitiveField('user_password')).toBe(true);
    expect(isSensitiveField('pass')).toBe(true);
    expect(isSensitiveField('new-password')).toBe(true);
  });

  it('should identify token and secret fields as sensitive', () => {
    expect(isSensitiveField('csrf_token')).toBe(true);
    expect(isSensitiveField('client_secret')).toBe(true);
    expect(isSensitiveField('secret-key')).toBe(true);
  });

  it('should identify financial/identity fields as sensitive', () => {
    expect(isSensitiveField('cardnumber')).toBe(true);
    expect(isSensitiveField('creditcard')).toBe(true);
    expect(isSensitiveField('cvv')).toBe(true);
    expect(isSensitiveField('cvc')).toBe(true);
    expect(isSensitiveField('ssn')).toBe(true);
    expect(isSensitiveField('pin_code')).toBe(true);
  });

  it('should be case-insensitive', () => {
    expect(isSensitiveField('USER_PASSWORD')).toBe(true);
    expect(isSensitiveField('CreditCard')).toBe(true);
    expect(isSensitiveField('SSN')).toBe(true);
  });

  it('should check across multiple attributes', () => {
    // Checking checking id
    expect(isSensitiveField('username', 'user-password-input')).toBe(true);
    // Checking checking autocomplete
    expect(isSensitiveField('username', 'user-id', 'current-password')).toBe(true);
    // Checking checking testid
    expect(isSensitiveField('username', 'user-id', 'username', 'password-qa')).toBe(true);
  });

  it('should return false for non-sensitive fields', () => {
    expect(isSensitiveField('username')).toBe(false);
    expect(isSensitiveField('email')).toBe(false);
    expect(isSensitiveField('search')).toBe(false);
    expect(isSensitiveField('first_name')).toBe(false);
    expect(isSensitiveField('address')).toBe(false);
    expect(isSensitiveField('zip_code')).toBe(false);
  });
});
