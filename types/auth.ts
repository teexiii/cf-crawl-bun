export interface AuthenticatedRequest extends Request {
	user?: any;
	log?: {
		info: (data: any) => void;
		error: (data: any) => void;
		warn: (data: any) => void;
		debug: (data: any) => void;
	};
	logEnd?: (statusCode: number, error?: any) => void;
}

export interface RouteParams {
	[key: string]: string;
}

export interface RouteHandler {
	(req: AuthenticatedRequest, params: RouteParams): Promise<(...args: any[]) => Promise<Response>>;
}

export interface Route {
	path: string;
	method: string;
	handler: RouteHandler;
	middleware?: Array<(req: AuthenticatedRequest, params: RouteParams) => Promise<Response | null>>;
}
