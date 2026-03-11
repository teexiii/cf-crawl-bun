import type { RouteParams, Route, AuthenticatedRequest } from '@/types/auth';

export function parsePathParams(routePath: string, requestPath: string): RouteParams | null {
	const routeParts = routePath.split('/').filter(Boolean);
	const requestParts = requestPath.split('/').filter(Boolean);

	const params: RouteParams = {};
	let routeIndex = 0;
	let requestIndex = 0;

	while (routeIndex < routeParts.length && requestIndex < requestParts.length) {
		const routePart = routeParts[routeIndex];
		const requestPart = requestParts[requestIndex];

		if (routePart.startsWith(':') && routePart.endsWith('*')) {
			const paramName = routePart.slice(1, -1);
			const remainingParts = requestParts.slice(requestIndex);
			params[paramName] = remainingParts.join('/');
			break;
		} else if (routePart.startsWith(':')) {
			const paramName = routePart.slice(1);
			params[paramName] = requestPart;
		} else if (routePart !== requestPart) {
			return null;
		}

		routeIndex++;
		requestIndex++;
	}

	if (routeIndex < routeParts.length) {
		const remainingRouteParts = routeParts.slice(routeIndex);
		const hasWildcard = remainingRouteParts.some((part) => part.startsWith(':') && part.endsWith('*'));
		if (!hasWildcard) {
			return null;
		}
	}

	if (requestIndex < requestParts.length) {
		const hasWildcard = routeParts.some((part) => part.startsWith(':') && part.endsWith('*'));
		if (!hasWildcard) {
			return null;
		}
	}

	return params;
}

let routesByMethod: Map<string, Route[]> | null = null;

function groupRoutesByMethod(routes: Route[]): Map<string, Route[]> {
	const grouped = new Map<string, Route[]>();
	for (const route of routes) {
		const method = route.method;
		if (!grouped.has(method)) {
			grouped.set(method, []);
		}
		grouped.get(method)!.push(route);
	}
	return grouped;
}

export function matchRoute(routes: Route[], req: AuthenticatedRequest): { route: Route; params: RouteParams } | null {
	const url = new URL(req.url);
	const method = req.method;
	const pathname = url.pathname;

	if (!routesByMethod) {
		routesByMethod = groupRoutesByMethod(routes);
	}

	const methodRoutes = routesByMethod.get(method);
	if (!methodRoutes) {
		return null;
	}

	for (const route of methodRoutes) {
		const params = parsePathParams(route.path, pathname);
		if (params) {
			return { route, params };
		}
	}

	return null;
}
