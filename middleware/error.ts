import { fail400, fail } from '@/lib/response';

export async function errorHandler<Args extends any[], Return>(fn: (...args: Args) => Promise<Return> | Return) {
	return async (...args: Args): Promise<Return | Response> => {
		try {
			return await fn(...args);
		} catch (error: any) {
			console.error('Error:', error);

			if (error instanceof SyntaxError && error.message.includes('JSON')) {
				return fail400('Invalid JSON in request body');
			}

			if (typeof error?.cause != 'undefined')
				return fail(`${error instanceof Error ? error.message : 'Unknown error'}`, error?.cause);

			return fail('Internal server error', 500);
		}
	};
}
