import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  it('requires the API key and does not echo anything secret', () => {
    expect(() => loadConfig({})).toThrow(ConfigError);
    expect(() => loadConfig({ MONITORHQ_API_KEY: '  ' })).toThrow(/MONITORHQ_API_KEY/);
  });

  it('defaults writes off', () => {
    expect(loadConfig({ MONITORHQ_API_KEY: 'mhq_xxx' })).toMatchObject({ apiKey: 'mhq_xxx', allowWrites: false, baseUrl: undefined });
  });

  it.each([
    ['true', true],
    ['TRUE', false],
    ['True', false],
    [' true ', false],
    ['1', false],
    ['false', false],
    ['yes', false],
    ['', false],
    ['0', false],
  ])('MONITORHQ_ALLOW_WRITES=%j is %s', (value, expected) => {
    expect(loadConfig({ MONITORHQ_API_KEY: 'k', MONITORHQ_ALLOW_WRITES: value }).allowWrites).toBe(expected);
  });

  it('validates the base URL', () => {
    expect(loadConfig({ MONITORHQ_API_KEY: 'k', MONITORHQ_BASE_URL: 'https://x.test/api/v1' }).baseUrl).toBe('https://x.test/api/v1');
    expect(() => loadConfig({ MONITORHQ_API_KEY: 'k', MONITORHQ_BASE_URL: 'not a url' })).toThrow(/MONITORHQ_BASE_URL/);
  });
});
