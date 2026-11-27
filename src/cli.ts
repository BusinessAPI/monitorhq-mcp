#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { MonitorHQ } from 'monitorhq';
import { ConfigError, loadConfig, sdkOptions } from './config.js';
import { createServer } from './server.js';
import { VERSION } from './version.js';

async function main(): Promise<void> {
  const config = loadConfig(process.env);
  const client = new MonitorHQ(config.apiKey, sdkOptions(config, `monitorhq-mcp/${VERSION}`));
  const server = createServer({
    client,
    allowWrites: config.allowWrites,
    reportDir: config.reportDir,
    secrets: [config.apiKey],
    maxCallsPerMinute: config.maxCallsPerMinute,
    maxAddsPerHour: config.maxAddsPerHour,
  });

  // stdout carries the protocol. Anything for humans goes to stderr, and never includes the key.
  process.stderr.write(`monitorhq-mcp ${VERSION} ready (${config.allowWrites ? 'writes enabled' : 'read only'})\n`);
  await server.connect(new StdioServerTransport());
}

main().catch((error: unknown) => {
  const message = error instanceof ConfigError ? error.message : 'monitorhq-mcp failed to start.';
  process.stderr.write(`${message}\n`);
  process.exit(1);
});
