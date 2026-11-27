import { existsSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, resolve } from 'node:path';

export interface Config {
  apiKey: string;
  baseUrl: string | undefined;
  allowWrites: boolean;
  reportDir: string | undefined;
  maxCallsPerMinute: number;
  maxAddsPerHour: number;
}

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

export const DEFAULT_MAX_CALLS_PER_MINUTE = 30;
export const DEFAULT_MAX_ADDS_PER_HOUR = 20;

function positiveInt(env: Record<string, string | undefined>, name: string, fallback: number): number {
  const raw = env[name];
  if (raw === undefined || raw.trim() === '') return fallback;
  if (!/^\d+$/.test(raw.trim()) || Number(raw) < 1) {
    throw new ConfigError(`${name} must be a whole number of 1 or more.`);
  }
  return Number(raw);
}

function checkBaseUrl(baseUrl: string): void {
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new ConfigError('MONITORHQ_BASE_URL is not a valid URL.');
  }
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]';
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) {
    throw new ConfigError('MONITORHQ_BASE_URL must use https (http is only allowed for localhost, 127.0.0.1 and [::1]).');
  }
}

function checkReportDir(raw: string): string {
  const expanded = raw === '~' ? homedir() : raw.startsWith('~/') ? resolve(homedir(), raw.slice(2)) : raw;
  if (!isAbsolute(expanded)) {
    throw new ConfigError('MONITORHQ_REPORT_DIR must be an absolute path (or start with ~/).');
  }
  const dir = resolve(expanded);
  let probe = dir;
  while (!existsSync(probe)) {
    const parent = dirname(probe);
    if (parent === probe) break;
    probe = parent;
  }
  if (existsSync(probe) && !statSync(probe).isDirectory()) {
    throw new ConfigError('MONITORHQ_REPORT_DIR is not a directory, and cannot become one.');
  }
  return dir;
}

export function loadConfig(env: Record<string, string | undefined>): Config {
  const apiKey = env.MONITORHQ_API_KEY?.trim();
  if (!apiKey) {
    throw new ConfigError('MONITORHQ_API_KEY is not set. Create an API token in MonitorHQ and pass it in the server environment.');
  }
  const baseUrl = env.MONITORHQ_BASE_URL?.trim() || undefined;
  if (baseUrl) checkBaseUrl(baseUrl);
  const reportDirRaw = env.MONITORHQ_REPORT_DIR?.trim();
  return {
    apiKey,
    baseUrl,
    allowWrites: env.MONITORHQ_ALLOW_WRITES === 'true',
    reportDir: reportDirRaw ? checkReportDir(reportDirRaw) : undefined,
    maxCallsPerMinute: positiveInt(env, 'MONITORHQ_MAX_CALLS_PER_MINUTE', DEFAULT_MAX_CALLS_PER_MINUTE),
    maxAddsPerHour: positiveInt(env, 'MONITORHQ_MAX_ADDS_PER_HOUR', DEFAULT_MAX_ADDS_PER_HOUR),
  };
}

export function sdkOptions(config: Config, userAgentSuffix: string) {
  return {
    ...(config.baseUrl ? { baseUrl: config.baseUrl } : {}),
    userAgentSuffix,
    maxRetries: 1,
    maxRetryAfterSeconds: 1,
    timeoutMs: 7000,
    maxReportBytes: 25 * 1024 * 1024,
  };
}
