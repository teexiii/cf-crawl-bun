import { success } from "@/lib/response";
import { errorHandler } from "@/middleware/error";
import type { AuthenticatedRequest, Route, RouteParams } from "@/types/auth";

export const defaultRoutes: Route[] = [
    {
        path: "/api/health-check",
        method: "GET",
        handler: async (req: AuthenticatedRequest, params: RouteParams) =>
            errorHandler(async () => {
                return success({ data: 1 });
            }),
    },
    {
        path: "/hz",
        method: "GET",
        handler: async (req: AuthenticatedRequest, params: RouteParams) =>
            errorHandler(async () => {
                return success({ data: 1 });
            }),
    },
];
