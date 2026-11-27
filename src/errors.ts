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

export class ToolInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ToolInputError';
  }
}

export class UnexpectedResponseError extends Error {
  constructor() {
    super('MonitorHQ returned an unexpected response.');
    this.name = 'UnexpectedResponseError';
  }
}

export class LocalRateLimitError extends Error {
  constructor(public readonly retryAfterSeconds: number, what: string) {
    super(`Rate limited locally (${what}). Try again in ${retryAfterSeconds} seconds.`);
    this.name = 'LocalRateLimitError';
  }
}

const MAX_LEN = 300;
const CONTROL_CHARS = new RegExp('[\\u0000-\\u001f\\u007f\\u2028\\u2029]+', 'g');

export function cleanText(value: unknown, max = MAX_LEN): string {
  const text = String(value ?? '')
    .replace(CONTROL_CHARS, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, Math.max(0, max - 3))}...` : text;
}

export function describeError(error: unknown, secrets: readonly string[] = []): string {
  let message = describe(error);
  for (const secret of secrets) {
    if (secret) message = message.split(secret).join('[redacted]');
  }
  return message;
}

function describe(error: unknown): string {
  if (error instanceof ToolInputError || error instanceof UnexpectedResponseError || error instanceof LocalRateLimitError) return error.message;
  if (error instanceof TypeError) return 'MonitorHQ returned an unexpected response.';

  if (error instanceof RateLimitError) {
    return error.retryAfterSeconds === null
      ? 'MonitorHQ rate limit reached (60 requests a minute per token, 30 for reports). Wait a minute and try again.'
      : `MonitorHQ rate limit reached. Retry after ${error.retryAfterSeconds} seconds.`;
  }
  if (error instanceof AlreadyMonitoredError) {
    return `This entity is already monitored by this team${error.uuid ? ` (uuid ${cleanText(error.uuid, 64)})` : ''}. Use get_monitoring with that uuid.`;
  }
  if (error instanceof CapacityExceededError) {
    return 'The plan limit for monitored entities is reached, so nothing was added. Stop a monitoring or upgrade the plan in MonitorHQ.';
  }
  if (error instanceof ValidationError) {
    const fields = Object.entries(error.fieldErrors)
      .map(([field, messages]) => `${field}: ${messages.map((m) => cleanText(m, 120)).join(' ')}`)
      .join('; ');
    return `MonitorHQ rejected the request: ${cleanText(error.message)}${fields ? ` (${fields})` : ''}`;
  }
  if (error instanceof NotFoundError) {
    return error.code === 'monitoring_not_found'
      ? 'No monitoring with that uuid exists for this team. It may be mistyped, belong to another team, or have been merged into the company ACN monitoring. Use list_monitorings with the acn filter to find the current uuid.'
      : `Not found: ${cleanText(error.message)}`;
  }
  if (error instanceof ConflictError) {
    return error.code === 'monitoring_stopped'
      ? 'This monitoring has been stopped, so a current report is not available.'
      : `Conflict: ${cleanText(error.message)}`;
  }
  if (error instanceof AuthenticationError) {
    return 'MonitorHQ did not accept the API key. Check MONITORHQ_API_KEY: the token may be wrong or revoked.';
  }
  if (error instanceof PermissionError) {
    return `The API token is not allowed to do this (${cleanText(error.message)}). Check the token abilities (read, create, update, delete), that API access is enabled for the subscription, and that stopping a monitoring needs a team owner.`;
  }
  if (error instanceof TimeoutError) {
    return 'The request to MonitorHQ timed out. Try again shortly.';
  }
  if (error instanceof ConnectionError) {
    return 'Could not reach MonitorHQ. Check the network connection and MONITORHQ_BASE_URL.';
  }
  if (error instanceof ServerError) {
    return `MonitorHQ had a server problem (HTTP ${error.status ?? 'unknown'}). Try again shortly.`;
  }
  if (error instanceof MonitorHQError) {
    return `MonitorHQ error${error.status ? ` (HTTP ${error.status})` : ''}: ${cleanText(error.message)}`;
  }
  return 'Unexpected error while calling MonitorHQ.';
}
