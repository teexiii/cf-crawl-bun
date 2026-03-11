# cf-crawl-bun

Cloudflare Browser Rendering `/` API wrapper — HTTP server, web UI, and MCP server built with Bun.

## Features

- **HTTP Proxy** — `/api/cf-proxy` forwards requests to Cloudflare API (avoids CORS)
- **Web UI** — `/` serves a static HTML dashboard for starting/monitoring crawl jobs
- **MCP Server** — Exposes `crawl-start`, `crawl-status`, `crawl-cancel` tools for AI agents

## Quick Start

```bash
bun install
bun run dev        # HTTP server (default port 3000)
```

Open `http://localhost:3000/` in your browser.

## Project Structure

```
├── index.ts                  # HTTP server entry point
├── mcp-server.ts             # MCP stdio entry point
├── config/                   # App config & env helpers
├── lib/
│   ├── cloudflare-crawl-api.ts  # CF Crawl API client (shared by routes + MCP)
│   ├── logger.ts
│   ├── response/             # HTTP response helpers
│   └── utils/                # Router & utilities
├── middleware/                # Error handler & request logger
├── mcp/
│   ├── server.ts             # MCP tool definitions
│   └── httpHandler.ts        # Streamable HTTP transport
├── routes/
│   ├── defaultRoutes.ts      # Health check routes
│   └── crawl-proxy-routes.ts # CF proxy + static page routes
├── static/
│   └── crawl.html            # Crawl UI (pure HTML, localStorage persistence)
└── types/                    # TypeScript interfaces
```

## API Routes

| Method          | Path                     | Description                  |
| --------------- | ------------------------ | ---------------------------- |
| GET             | `/`                      | Web UI                       |
| GET/POST/DELETE | `/api/cf-proxy?path=...` | Proxy to Cloudflare API      |
| POST            | `/mcp`                   | MCP Streamable HTTP endpoint |
| GET             | `/api/health-check`      | Health check                 |

## MCP Tools

| Tool           | Description                                              |
| -------------- | -------------------------------------------------------- |
| `crawl-start`  | Start a crawl job (url, limit, depth, formats, patterns) |
| `crawl-status` | Get job status & results (with pagination)               |
| `crawl-cancel` | Cancel a running job                                     |

### MCP Configuration

**Stdio** (Claude Desktop / Claude Code):

```json
{
    "mcpServers": {
        "cf-crawl": {
            "command": "bun",
            "args": ["run", "mcp-server.ts"],
            "cwd": "/path/to/cf-crawl-bun"
        }
    }
}
```

**HTTP** — POST to `http://localhost:3000/mcp`

## Web UI

The crawl dashboard at `/` provides:

- Configuration fields (Account ID, API Token, URL)
- All optional crawl parameters (limit, depth, source, formats, patterns, etc.)
- Auto-saves all inputs to localStorage
- Real-time polling with configurable interval
- Expandable results with markdown/html/json content
- Live log panel

## Environment Variables

| Variable   | Default    | Description             |
| ---------- | ---------- | ----------------------- |
| `PORT`     | `3000`     | Server port             |
| `ENV`      | `NODE_ENV` | Environment name        |
| `BASE_URL` | —          | Base URL for the server |

## Scripts

```bash
bun run dev    # Watch mode
bun run start  # Production
bun run build  # Bundle to dist/
bun run mcp    # MCP stdio server
```
