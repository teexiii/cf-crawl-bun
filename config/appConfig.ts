import env from '@/config/env';

const appConfig = {
	port: parseInt(process.env.PORT || '3000', 10),
	env: env('ENV', true, process.env.NODE_ENV),

	normalize(str: string) {
		try {
			let result = str;
			if (result?.endsWith('/')) result = result.slice(0, -1);
			if (!result?.startsWith('/')) result = `/${result}`;
			return result;
		} catch (error) {
			throw new Error(`normalize failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
		}
	},

	getBaseUrl: (url = '') => {
		url = appConfig.normalize(url);
		return `${env('BASE_URL', true, '')}${url}`;
	},
} as const;

export default appConfig;
