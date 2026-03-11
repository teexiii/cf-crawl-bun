import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

// Load .env from the project root (Claude Desktop may spawn us with a different cwd)
const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(__dirname, '.env');

const envFile = Bun.file(envPath);
if (await envFile.exists()) {
	const text = await envFile.text();
	for (const line of text.split('\n')) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) continue;
		const eqIndex = trimmed.indexOf('=');
		if (eqIndex === -1) continue;
		const key = trimmed.slice(0, eqIndex).trim();
		const value = trimmed
			.slice(eqIndex + 1)
			.trim()
			.replace(/^["']|["']$/g, '');
		if (!process.env[key]) process.env[key] = value;
	}
}

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createMcpServer } from '@/mcp/server';
import pkg from '@/package.json';

// ─── Stdio entry point (for local AI tools) ──────────────
async function main() {
	const server = createMcpServer();
	const transport = new StdioServerTransport();
	await server.connect(transport);

	console.error(`${pkg.name} MCP server running on stdio`);
}

main().catch((error) => {
	console.error('Fatal MCP error:', error);
	process.exit(1);
});
