# Changelog

## 1.0.2 - 2026-11-27

- Fix the CI and publish workflows

## 1.0.1 - 2026-11-27

- Add CI and publish workflows

## 1.0.0 - 2026-11-27

- stdio MCP server, run with `npx monitorhq-mcp`
- Read tools: identifier check, list, snapshot, history, account, subscription, PDF report
- Write tools (add, change risk level, stop) registered only when `MONITORHQ_ALLOW_WRITES=true`
- Tool output fenced as data, with local call limits and a hardened report folder
