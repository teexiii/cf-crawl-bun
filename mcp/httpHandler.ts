import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { createMcpServer } from '@/mcp/server';
import { v4 } from 'uuid';

// ─── Transport & Server management ────────────────────────
const sessions = new Map<string, { transport: WebStandardStreamableHTTPServerTransport }>();

/**
 * Handle MCP requests at /mcp endpoint.
 * Each session gets its own transport and server instance.
 */
export async function handleMcpRequest(req: Request): Promise<Response> {
	// CORS for MCP
	if (req.method === 'OPTIONS') {
		return new Response(null, {
			headers: {
				'Access-Control-Allow-Origin': '*',
				'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
				'Access-Control-Allow-Headers': 'Content-Type, Authorization, Mcp-Session-Id',
				'Access-Control-Expose-Headers': 'Mcp-Session-Id',
				'Access-Control-Max-Age': '86400',
			},
		});
	}

	// Check for existing session
	const sessionId = req.headers.get('mcp-session-id');

	if (sessionId) {
		const session = sessions.get(sessionId);
		if (session) {
			return session.transport.handleRequest(req);
		}
		if (req.method !== 'POST') {
			return new Response(JSON.stringify({ error: 'Session not found' }), {
				status: 404,
				headers: { 'Content-Type': 'application/json' },
			});
		}
	}

	// New session: create transport + server
	const transport = new WebStandardStreamableHTTPServerTransport({
		sessionIdGenerator: () => v4(),
		onsessioninitialized: (id) => {
			sessions.set(id, { transport });
		},
		onsessionclosed: (id) => {
			sessions.delete(id);
		},
	});

	const server = createMcpServer();
	await server.connect(transport);

	return transport.handleRequest(req);
}
