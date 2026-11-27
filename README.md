# MonitorHQ MCP server

MCP server for [MonitorHQ](https://monitorhq.com.au), Australian company, trust, sole trader and ABN monitoring. Lets an AI assistant check ABNs and ACNs, read ASIC, ABR, PPSR, trade mark and licence register snapshots, and review change history.

## What you can monitor

Companies by ACN, and any other entity with an ABN: trusts, sole traders, partnerships and more.

- ABR: ABN status, GST registration and business names (every entity)
- ASIC company details: status, addresses and lodged documents (companies)
- PPSR security interest registrations (ACN, ARBN and ARSN entities, not ABN-only)
- ASIC insolvency notices (companies)
- IP Australia trade marks owned by the entity
- ASIC AFS and credit licences and representatives, and the ACNC charity register

Entities are matched by ABN or ACN, never by name.

## Install

Add to your MCP client config (Cursor: `.cursor/mcp.json`; desktop apps: their MCP servers config file):

```json
{
  "mcpServers": {
    "monitorhq": {
      "command": "npx",
      "args": ["-y", "monitorhq-mcp"],
      "env": { "MONITORHQ_API_KEY": "YOUR_API_TOKEN" }
    }
  }
}
```

Node 18+. Use a token with the `read` ability to start.

## Environment

| Variable | Meaning |
| --- | --- |
| `MONITORHQ_API_KEY` | Required. MonitorHQ API token. |
| `MONITORHQ_BASE_URL` | Default `https://monitorhq.com.au/api/v1`. https only, except localhost. |
| `MONITORHQ_ALLOW_WRITES` | Exactly `true` enables the write tools. Default off. |
| `MONITORHQ_REPORT_DIR` | Absolute folder for PDF reports. Default is a per-user folder in the temp directory. |
| `MONITORHQ_MAX_CALLS_PER_MINUTE` | Local cap on tool calls. Default 30. |
| `MONITORHQ_MAX_ADDS_PER_HOUR` | Local cap on `add_monitoring`. Default 20. |

## Tools

| Tool | Does |
| --- | --- |
| `check_identifier` | Validates an ACN or ABN (format and checksum only). |
| `list_monitorings` | Lists monitored entities. Filters: `acn`, `abn`, `risk_level`, `stopped_only`, paging. |
| `get_monitoring` | Latest snapshot: ASIC and ABR details, trade marks, licence and charity listings, insolvency notices, PPSR status. |
| `get_monitoring_history` | Change history. Filters: `event_type`, `detected_since`, paging. |
| `get_account`, `get_subscription` | Account, plan, limits and usage. |
| `get_monitoring_report` | PDF report, saved to a file or returned inline. |
| `add_monitoring` | Write. Starts monitoring by ACN or ABN. Billable against entity capacity. |
| `update_monitoring_risk_level` | Write. Sets `high`, `standard` or `low`. |
| `stop_monitoring` | Write. Removes the entity from the monitoring list. Destructive. |

## Security

- Writes are off by default. An agent should not add billable entities or stop monitoring unless you opt in. Use a token with only the abilities you need.
- Register data is untrusted. Every data block is fenced in `<monitorhq-data>` with a fixed preamble, and the fence cannot be closed from inside the data.
- Reports go to `MONITORHQ_REPORT_DIR`, never a caller path. The folder must be a real directory you own with no group or other write. At most 100 reports are kept. Only PDFs up to 25 MiB are saved.
- The API token is never logged or returned in errors.

## Development

`npm install && npm run build && npm test`. To develop against a local checkout of the SDK, run `npm run use:local`, and `npm run use:registry` before releasing.

## Licence

MIT
