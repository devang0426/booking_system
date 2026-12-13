import { describe, expect, it } from 'vitest';

import { validateLogin, validateRegister } from './validation';

describe('validateRegister', () => {
  it('asks for every field when all are empty', () => {
    const errors = validateRegister({ name: '  ', email: '', password: '' });

    expect(errors).toEqual({
      name: 'Enter your name.',
      email: 'Enter your email.',
      password: 'Use at least 8 characters',
    });
  });

  it('asks for at least 8 characters in the password, as the server does', () => {
    const errors = validateRegister({
      name: 'Asha',
      email: 'asha@example.com',
      password: '1234567',
    });

    expect(errors).toEqual({ password: 'Use at least 8 characters' });
  });

  it('rejects an email without an @ and a domain', () => {
    const errors = validateRegister({ name: 'Asha', email: 'asha.example', password: '12345678' });

    expect(errors).toEqual({ email: 'Enter an email like name@example.com.' });
  });

  it('has no errors for a good name, email and password', () => {
    const errors = validateRegister({
      name: 'Asha',
      email: ' asha@example.com ',
      password: '12345678',
    });

    expect(errors).toEqual({});
  });
});

describe('validateLogin', () => {
  it('asks for the email and password when they are empty', () => {
    const errors = validateLogin({ email: '', password: '' });

    expect(errors).toEqual({ email: 'Enter your email.', password: 'Enter your password.' });
  });

  // The server checks only that a login password is present; a wrong one is a 401.
  it('accepts a short password, as the server does on login', () => {
    const errors = validateLogin({ email: 'asha@example.com', password: 'short' });

    expect(errors).toEqual({});
  });
});
