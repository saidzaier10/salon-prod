describe('config/env', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret-key-not-for-prod-32chars-minimum';
  });

  afterEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
  });

  test('loads default development configuration', () => {
    delete process.env.NODE_ENV;
    delete process.env.FRONTEND_URL;
    delete process.env.CANCEL_DEADLINE_HOURS;

    const { env } = require('../../config/env');

    expect(env.nodeEnv).toBe('development');
    expect(env.frontendUrl).toBe('http://localhost:5173');
    expect(env.corsAllowedOrigins).toEqual(['http://localhost:5173']);
    expect(env.cancelDeadlineHours).toBe(2);
  });

  test('parses multiple CORS origins from FRONTEND_URL', () => {
    process.env.FRONTEND_URL = 'https://a.example.com, https://b.example.com';

    const { env } = require('../../config/env');

    expect(env.corsAllowedOrigins).toEqual([
      'https://a.example.com',
      'https://b.example.com',
    ]);
  });

  test('throws in production when FRONTEND_URL is empty', () => {
    process.env.NODE_ENV = 'production';
    process.env.FRONTEND_URL = '';

    expect(() => require('../../config/env')).toThrow(
      'FRONTEND_URL doit être défini en production.'
    );
  });

  test('throws when cancellation deadline is outside accepted range', () => {
    process.env.CANCEL_DEADLINE_HOURS = '0';

    expect(() => require('../../config/env')).toThrow(
      'CANCEL_DEADLINE_HOURS doit être compris entre 1 et 72.'
    );
  });

  test('throws when JWT secret is weak', () => {
    process.env.JWT_SECRET = 'weak-secret';

    expect(() => require('../../config/env')).toThrow(
      'JWT_SECRET doit être défini et contenir au moins 32 caractères.'
    );
  });
});
