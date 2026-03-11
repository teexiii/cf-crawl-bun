/**
 * Cloudflare Browser Rendering /crawl API client.
 * Used by both the HTTP proxy route and MCP tools.
 */

const CF_API_BASE = 'https://api.cloudflare.com';

export interface CrawlStartParams {
	accountId: string;
	apiToken: string;
	url: string;
	limit?: number;
	depth?: number;
	source?: 'all' | 'sitemaps' | 'links';
	formats?: ('html' | 'markdown' | 'json')[];
	render?: boolean;
	maxAge?: number;
	modifiedSince?: number;
	includeExternalLinks?: boolean;
	includeSubdomains?: boolean;
	includePatterns?: string[];
	excludePatterns?: string[];
}

export interface CrawlRecord {
	url: string;
	status: string;
	html?: string;
	markdown?: string;
	json?: unknown;
	metadata?: { status?: number; title?: string; url?: string };
}

export interface CrawlResult {
	id: string;
	status: string;
	browserSecondsUsed?: number;
	total?: number;
	finished?: number;
	records?: CrawlRecord[];
	cursor?: number;
}

/** Start a new crawl job. Returns the job ID string. */
export async function startCrawl(params: CrawlStartParams): Promise<{ success: boolean; result?: string; error?: string }> {
	const { accountId, apiToken, ...rest } = params;

	// Build request body
	const body: Record<string, unknown> = { url: rest.url };
	if (rest.limit) body.limit = rest.limit;
	if (rest.depth) body.depth = rest.depth;
	if (rest.source && rest.source !== 'all') body.source = rest.source;
	if (rest.formats?.length) body.formats = rest.formats;
	if (rest.render === false) body.render = false;
	if (rest.maxAge) body.maxAge = rest.maxAge;
	if (rest.modifiedSince) body.modifiedSince = rest.modifiedSince;

	const options: Record<string, unknown> = {};
	if (rest.includeExternalLinks) options.includeExternalLinks = true;
	if (rest.includeSubdomains) options.includeSubdomains = true;
	if (rest.includePatterns?.length) options.includePatterns = rest.includePatterns;
	if (rest.excludePatterns?.length) options.excludePatterns = rest.excludePatterns;
	if (Object.keys(options).length) body.options = options;

	const res = await fetch(`${CF_API_BASE}/client/v4/accounts/${accountId}/browser-rendering/crawl`, {
		method: 'POST',
		headers: { Authorization: `Bearer ${apiToken}`, 'Content-Type': 'application/json' },
		body: JSON.stringify(body),
	});

	const data = await res.json() as any;
	if (!data.success) {
		return { success: false, error: data.errors?.map((e: any) => e.message).join(', ') || 'Unknown error' };
	}
	return { success: true, result: data.result as string };
}

/** Get crawl job status/results. */
export async function getCrawlStatus(
	accountId: string,
	apiToken: string,
	jobId: string,
	opts?: { limit?: number; status?: string; cursor?: number }
): Promise<{ success: boolean; result?: CrawlResult; error?: string }> {
	const params = new URLSearchParams();
	if (opts?.limit) params.set('limit', String(opts.limit));
	if (opts?.status) params.set('status', opts.status);
	if (opts?.cursor) params.set('cursor', String(opts.cursor));

	const qs = params.toString() ? `?${params.toString()}` : '';
	const res = await fetch(
		`${CF_API_BASE}/client/v4/accounts/${accountId}/browser-rendering/crawl/${jobId}${qs}`,
		{ headers: { Authorization: `Bearer ${apiToken}` } }
	);

	const data = await res.json() as any;
	if (!data.success) {
		return { success: false, error: data.errors?.map((e: any) => e.message).join(', ') || 'Unknown error' };
	}
	return { success: true, result: data.result as CrawlResult };
}

/** Cancel a running crawl job. */
export async function cancelCrawl(
	accountId: string,
	apiToken: string,
	jobId: string
): Promise<{ success: boolean; error?: string }> {
	const res = await fetch(
		`${CF_API_BASE}/client/v4/accounts/${accountId}/browser-rendering/crawl/${jobId}`,
		{ method: 'DELETE', headers: { Authorization: `Bearer ${apiToken}` } }
	);

	if (res.ok) return { success: true };
	const data = await res.json() as any;
	return { success: false, error: data.errors?.map((e: any) => e.message).join(', ') || `HTTP ${res.status}` };
}
