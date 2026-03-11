import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import pkg from '@/package.json';
import { startCrawl, getCrawlStatus, cancelCrawl } from '@/lib/cloudflare-crawl-api';

// ─── Create & configure MCP Server ────────────────────────
export function createMcpServer(): McpServer {
	const server = new McpServer({
		name: pkg.name,
		version: pkg.version,
	});

	// ═══════════════════════════════════════════════════════
	// TOOLS
	// ═══════════════════════════════════════════════════════

	server.registerTool(
		'ping',
		{
			title: 'Ping',
			description: 'Check if the server is alive',
			inputSchema: {},
		},
		async () => {
			return { content: [{ type: 'text' as const, text: 'pong' }] };
		}
	);

	// --- crawl-start: Initiate a Cloudflare crawl job ---
	server.registerTool(
		'crawl-start',
		{
			title: 'Start Crawl',
			description: 'Start a Cloudflare Browser Rendering crawl job. Returns a job ID for polling.',
			inputSchema: z.object({
				accountId: z.string().describe('Cloudflare account ID'),
				apiToken: z.string().describe('Cloudflare API token with Browser Rendering permission'),
				url: z.string().describe('URL to crawl'),
				limit: z.number().optional().describe('Max pages to crawl (default 10, max 100000)'),
				depth: z.number().optional().describe('Max link depth from starting URL'),
				source: z.enum(['all', 'sitemaps', 'links']).optional().describe('URL discovery source (default: all)'),
				formats: z.array(z.enum(['html', 'markdown', 'json'])).optional().describe('Output formats (default: html)'),
				render: z.boolean().optional().describe('Render JS with headless browser (default: true)'),
				maxAge: z.number().optional().describe('Max cache age in seconds (default 86400)'),
				modifiedSince: z.number().optional().describe('Unix timestamp - only crawl pages modified since'),
				includeExternalLinks: z.boolean().optional().describe('Follow external domain links'),
				includeSubdomains: z.boolean().optional().describe('Follow subdomain links'),
				includePatterns: z.array(z.string()).optional().describe('Wildcard patterns to include'),
				excludePatterns: z.array(z.string()).optional().describe('Wildcard patterns to exclude'),
			}),
		},
		async (params) => {
			const result = await startCrawl(params);
			if (!result.success) {
				return { content: [{ type: 'text' as const, text: `Error: ${result.error}` }], isError: true };
			}
			return { content: [{ type: 'text' as const, text: JSON.stringify({ jobId: result.result }, null, 2) }] };
		}
	);

	// --- crawl-status: Get crawl job results ---
	server.registerTool(
		'crawl-status',
		{
			title: 'Get Crawl Status',
			description: 'Get status and results of a Cloudflare crawl job.',
			inputSchema: z.object({
				accountId: z.string().describe('Cloudflare account ID'),
				apiToken: z.string().describe('Cloudflare API token'),
				jobId: z.string().describe('Crawl job ID from crawl-start'),
				limit: z.number().optional().describe('Max records to return'),
				status: z.string().optional().describe('Filter by URL status: queued, completed, disallowed, skipped, errored, cancelled'),
				cursor: z.number().optional().describe('Pagination cursor'),
			}),
		},
		async (params) => {
			const { accountId, apiToken, jobId, ...opts } = params;
			const result = await getCrawlStatus(accountId, apiToken, jobId, opts);
			if (!result.success) {
				return { content: [{ type: 'text' as const, text: `Error: ${result.error}` }], isError: true };
			}
			return { content: [{ type: 'text' as const, text: JSON.stringify(result.result, null, 2) }] };
		}
	);

	// --- crawl-cancel: Cancel a running crawl job ---
	server.registerTool(
		'crawl-cancel',
		{
			title: 'Cancel Crawl',
			description: 'Cancel a running Cloudflare crawl job.',
			inputSchema: z.object({
				accountId: z.string().describe('Cloudflare account ID'),
				apiToken: z.string().describe('Cloudflare API token'),
				jobId: z.string().describe('Crawl job ID to cancel'),
			}),
		},
		async (params) => {
			const { accountId, apiToken, jobId } = params;
			const result = await cancelCrawl(accountId, apiToken, jobId);
			if (!result.success) {
				return { content: [{ type: 'text' as const, text: `Error: ${result.error}` }], isError: true };
			}
			return { content: [{ type: 'text' as const, text: 'Crawl job cancelled successfully.' }] };
		}
	);

	return server;
}
