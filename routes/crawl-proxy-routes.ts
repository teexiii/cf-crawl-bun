import { fail, fail400, fail500 } from "@/lib/response";
import { errorHandler } from "@/middleware/error";
import { logger } from "@/lib/logger";
import type { AuthenticatedRequest, Route, RouteParams } from "@/types/auth";

const CF_API_BASE = "https://api.cloudflare.com";

/**
 * Proxy route for Cloudflare API calls from the crawl UI.
 * Accepts ?path=/client/v4/accounts/... and forwards the request.
 */
export const crawlProxyRoutes: Route[] = [
    // Proxy: forwards requests to Cloudflare API (GET, POST, DELETE)
    {
        path: "/api/cf-proxy",
        method: "GET",
        handler: async (req: AuthenticatedRequest, params: RouteParams) => errorHandler(async () => proxyCfRequest(req)),
    },
    {
        path: "/api/cf-proxy",
        method: "POST",
        handler: async (req: AuthenticatedRequest, params: RouteParams) => errorHandler(async () => proxyCfRequest(req)),
    },
    {
        path: "/api/cf-proxy",
        method: "DELETE",
        handler: async (req: AuthenticatedRequest, params: RouteParams) => errorHandler(async () => proxyCfRequest(req)),
    },

    // Serve the static crawl UI page
    {
        path: "/",
        method: "GET",
        handler: async (req: AuthenticatedRequest, params: RouteParams) =>
            errorHandler(async () => {
                const filePath = `${import.meta.dir}/../static/crawl.html`;
                const file = Bun.file(filePath);
                const exists = await file.exists();
                if (!exists) return fail("Page not found", 404);
                return new Response(file, {
                    headers: {
                        "Content-Type": "text/html; charset=utf-8",
                        "Access-Control-Allow-Origin": "*",
                    },
                });
            }),
    },
];

/** Forward the request to Cloudflare API, streaming the response back. */
async function proxyCfRequest(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const cfPath = url.searchParams.get("path");

    if (!cfPath) {
        return fail400('Missing "path" query parameter');
    }

    // Build upstream URL
    const upstream = `${CF_API_BASE}${cfPath}`;

    // Forward relevant headers
    const forwardHeaders: Record<string, string> = {};
    const auth = req.headers.get("Authorization");
    if (auth) forwardHeaders["Authorization"] = auth;
    const ct = req.headers.get("Content-Type");
    if (ct) forwardHeaders["Content-Type"] = ct;

    try {
        const init: RequestInit = {
            method: req.method,
            headers: forwardHeaders,
        };

        // Forward body for POST/PUT/PATCH
        if (["POST", "PUT", "PATCH"].includes(req.method)) {
            init.body = await req.text();
        }

        logger.info(`CF Proxy → ${req.method} ${upstream}`);

        const cfRes = await fetch(upstream, init);
        const body = await cfRes.text();

        return new Response(body, {
            status: cfRes.status,
            headers: {
                "Content-Type": cfRes.headers.get("Content-Type") || "application/json",
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type, Authorization",
            },
        });
    } catch (error) {
        logger.error(`CF Proxy error: ${error instanceof Error ? error.message : String(error)}`);
        return fail500(`Proxy error: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
}
