import { defaultRoutes } from '@/routes/defaultRoutes';
import { crawlProxyRoutes } from '@/routes/crawl-proxy-routes';
import type { Route } from '@/types/auth';

export const routes: Route[] = [
	//
	...defaultRoutes,
	...crawlProxyRoutes,
];
