import { describe, expect, it } from 'vitest';
import {
  AlreadyMonitoredError,
  AuthenticationError,
  CapacityExceededError,
  ConflictError,
  ConnectionError,
  MonitorHQError,
  NotFoundError,
  PermissionError,
  RateLimitError,
  ServerError,
  TimeoutError,
  ValidationError,
} from 'monitorhq';
import { ToolInputError, cleanText, describeError } from '../src/errors.js';

describe('describeError', () => {
  it.each([
    [new RateLimitError('x', { retryAfterSeconds: 42 }), /Retry after 42 seconds/],
    [new RateLimitError('x'), /Wait a minute/],
    [new AlreadyMonitoredError('x', { uuid: 'abc' }), /already monitored.*abc/],
    [new CapacityExceededError('x'), /plan limit/],
    [new ValidationError('Bad', { fieldErrors: { risk_level: ['Must be high.'] } }), /Bad.*risk_level: Must be high\./],
    [new NotFoundError('nope', { code: 'monitoring_not_found' }), /No monitoring with that uuid/],
    [new NotFoundError('other'), /Not found: other/],
    [new ConflictError('x', { code: 'monitoring_stopped' }), /has been stopped/],
    [new AuthenticationError('Unauthenticated.'), /did not accept the API key/],
    [new PermissionError('Invalid ability provided.'), /not allowed.*Invalid ability provided/],
    [new TimeoutError('t'), /timed out/],
    [new ConnectionError('c'), /Could not reach/],
    [new ServerError('s', { status: 503 }), /HTTP 503/],
    [new MonitorHQError('odd', { status: 418 }), /HTTP 418.*odd/],
    [new ToolInputError('Provide an acn.'), /^Provide an acn\.$/],
    [new Error('boom'), /Unexpected error/],
    ['a string', /Unexpected error/],
  ])('maps %#', (error, pattern) => {
    expect(describeError(error)).toMatch(pattern);
  });

  it('never leaks a stack trace or the raw message of unknown errors', () => {
    const e = new Error('connect ECONNREFUSED with key mhq_secret_123');
    const out = describeError(e);
    expect(out).not.toContain('mhq_secret_123');
    expect(out).not.toMatch(/\bat \w+.*\(/);
  });

  it('redacts configured secrets from API supplied messages', () => {
    const out = describeError(new PermissionError('token mhq_secret_123 cannot do this'), ['mhq_secret_123']);
    expect(out).not.toContain('mhq_secret_123');
    expect(out).toContain('[redacted]');
  });
});

describe('cleanText', () => {
  it('flattens control characters and truncates', () => {
    expect(cleanText('a\nb\r\tc')).toBe('a b c');
    expect(cleanText('x'.repeat(400), 50)).toHaveLength(50);
  });
});
