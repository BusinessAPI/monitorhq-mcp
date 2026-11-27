import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { NotFoundError, RateLimitError } from 'monitorhq';
import { describe, expect, it } from 'vitest';
import { createServer } from '../src/server.js';
import { UUID, detail, row, stubClient } from './helpers.js';

async function connect(allowWrites: boolean, secrets: string[] = []) {
  const { stub, client } = stubClient();
  const server = createServer({ client, allowWrites, secrets });
  const [a, b] = InMemoryTransport.createLinkedPair();
  const mcp = new Client({ name: 'test', version: '1.0.0' });
  await Promise.all([server.connect(a), mcp.connect(b)]);
  return { stub, mcp };
}

describe('write gating', () => {
  it('exposes only read tools by default', async () => {
    const { mcp } = await connect(false);
    const names = (await mcp.listTools()).tools.map((t) => t.name);
    expect(names).toHaveLength(7);
    expect(names).not.toContain('add_monitoring');
    expect(names).not.toContain('stop_monitoring');
    expect(names).not.toContain('update_monitoring_risk_level');
  });

  it('exposes write tools when enabled, with annotations', async () => {
    const { mcp } = await connect(true);
    const tools = (await mcp.listTools()).tools;
    expect(tools).toHaveLength(10);
    const stop = tools.find((t) => t.name === 'stop_monitoring')!;
    expect(stop.annotations).toMatchObject({ destructiveHint: true, readOnlyHint: false, idempotentHint: true });
    const list = tools.find((t) => t.name === 'list_monitorings')!;
    expect(list.annotations).toMatchObject({ readOnlyHint: true });
    expect(JSON.stringify(list.inputSchema)).toContain('risk_level');
  });

  it('refuses to call a write tool that is not registered', async () => {
    const { mcp, stub } = await connect(false);
    const result = await mcp.callTool({ name: 'stop_monitoring', arguments: { uuid: UUID } }).catch((e: Error) => e);
    const failed = result instanceof Error || (result as { isError?: boolean }).isError === true;
    expect(failed).toBe(true);
    expect(stub.monitorings.stop).not.toHaveBeenCalled();
  });
});

describe('calls over the protocol', () => {
  it('returns structured content and text', async () => {
    const { mcp, stub } = await connect(false);
    stub.monitorings.get.mockResolvedValue(detail);
    const res = await mcp.callTool({ name: 'get_monitoring', arguments: { uuid: UUID } });
    expect(res.isError).toBeFalsy();
    expect((res.structuredContent as { uuid: string }).uuid).toBe(UUID);
    expect((res.content as Array<{ text: string }>)[0]!.text).toContain('Example Pty Ltd');
  });

  it('rejects invalid input before calling the API', async () => {
    const { mcp, stub } = await connect(false);
    const res = await mcp.callTool({ name: 'get_monitoring', arguments: { uuid: 'not-a-uuid' } }).catch((e: Error) => e);
    const failed = res instanceof Error || (res as { isError?: boolean }).isError === true;
    expect(failed).toBe(true);
    expect(stub.monitorings.get).not.toHaveBeenCalled();

    const bad = await mcp.callTool({ name: 'list_monitorings', arguments: { acn: '12345' } }).catch((e: Error) => e);
    expect(bad instanceof Error || (bad as { isError?: boolean }).isError === true).toBe(true);
    expect(stub.monitorings.list).not.toHaveBeenCalled();
  });

  it('turns API failures into tool errors with an actionable message', async () => {
    const { mcp, stub } = await connect(false);
    stub.monitorings.get.mockRejectedValueOnce(new NotFoundError('Monitoring not found', { status: 404, code: 'monitoring_not_found' }));
    const nf = await mcp.callTool({ name: 'get_monitoring', arguments: { uuid: UUID } });
    expect(nf.isError).toBe(true);
    expect((nf.content as Array<{ text: string }>)[0]!.text).toMatch(/No monitoring with that uuid/);

    stub.monitorings.list.mockRejectedValueOnce(new RateLimitError('Too Many Attempts.', { status: 429, retryAfterSeconds: 17 }));
    const rl = await mcp.callTool({ name: 'list_monitorings', arguments: {} });
    expect(rl.isError).toBe(true);
    expect((rl.content as Array<{ text: string }>)[0]!.text).toMatch(/Retry after 17 seconds/);
  });

  it('does not leak the key or a stack from unexpected errors', async () => {
    const { mcp, stub } = await connect(true, ['mhq_secret_123']);
    stub.monitorings.add.mockRejectedValueOnce(new Error('failed with mhq_secret_123 at /app/node_modules/x.js:1:1'));
    const res = await mcp.callTool({ name: 'add_monitoring', arguments: { acn: '123456789', risk_level: 'high' } });
    expect(res.isError).toBe(true);
    const body = JSON.stringify(res);
    expect(body).not.toContain('mhq_secret_123');
    expect(body).not.toContain('node_modules');
  });

  it('runs a write tool when enabled', async () => {
    const { mcp, stub } = await connect(true);
    stub.monitorings.stop.mockResolvedValue({ message: 'Monitoring stopped successfully' });
    const res = await mcp.callTool({ name: 'stop_monitoring', arguments: { uuid: UUID } });
    expect(res.isError).toBeFalsy();
    expect(stub.monitorings.stop).toHaveBeenCalledWith(UUID);
    void row;
  });
});
