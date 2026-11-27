import { vi } from 'vitest';
import type { MonitorHQClient } from '../src/tools.js';

export const UUID = '123e4567-e89b-12d3-a456-426614174000';

export const row = {
  uuid: UUID,
  entity_name: 'Example Pty Ltd',
  entity_type: 'APTY',
  acn: '123456789',
  abn: '12345678901',
  risk_level: 'high' as const,
  added_at: '2026-01-15T10:00:00+00:00',
  last_checked_at: null,
  consecutive_failures: 0,
  acn_last_checked_at: null,
  abn_last_checked_at: null,
  acn_consecutive_failures: 0,
  abn_consecutive_failures: 0,
  entity_state: { entity_type: 'APTY', acn_status: 'REGD', abn_status: 'Active', gst_registered: true, gst_date: null, business_names: [], is_terminal: false },
};

export const detail = {
  uuid: UUID,
  risk_level: 'high' as const,
  added_at: row.added_at,
  last_checked_at: null,
  consecutive_failures: 0,
  acn_last_checked_at: null,
  abn_last_checked_at: null,
  acn_consecutive_failures: 0,
  abn_consecutive_failures: 0,
  entity_state: row.entity_state,
  entity_details: {
    entity_name: 'Example Pty Ltd',
    entity_type: 'APTY',
    acn: '123456789',
    abn: '12345678901',
    state: 'VIC',
    acn_status: 'REGD',
    acn_registration_date: null,
    acn_review_date: null,
    abn_status: 'Active',
    abn_registration_date: null,
    gst_date: null,
    primary_address: {},
    secondary_address: {},
    business_names: [],
    former_names: [],
  },
  trade_marks: [{ number: '1' }],
  trade_marks_synced_at: null,
  registrations: [{ is_current: true }, { is_current: false }],
  registrations_updated_at: null,
  insolvency_notices: [],
  ppsr: { monitored: true, status: 'active', organisation_number_type: 'ACN', since: null },
  recent_history: [],
};

export function pageOf<T>(data: T[], next: string | null = null) {
  return { data, links: { first: null, last: null, prev: null, next }, meta: { current_page: 1, from: 1, path: '', per_page: 25, to: data.length } };
}

export function stubClient() {
  const stub = {
    account: { get: vi.fn() },
    subscription: { get: vi.fn() },
    identifiers: { check: vi.fn() },
    monitorings: {
      list: vi.fn(),
      get: vi.fn(),
      history: vi.fn(),
      report: vi.fn(),
      add: vi.fn(),
      update: vi.fn(),
      stop: vi.fn(),
    },
  };
  return { stub, client: stub as unknown as MonitorHQClient };
}
