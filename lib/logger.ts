import { isProd } from '@/config';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const originalConsole = {
	log: console.log.bind(console),
	info: console.info.bind(console),
	warn: console.warn.bind(console),
	error: console.error.bind(console),
	debug: console.debug.bind(console),
};

function serializeValue(val: unknown): unknown {
	if (val instanceof Error) {
		const obj: Record<string, unknown> = {
			name: val.name,
			message: val.message,
			stack: val.stack,
		};
		if (val.cause) obj.cause = serializeValue(val.cause);
		return obj;
	}
	if (Array.isArray(val)) return val.map(serializeValue);
	return val;
}

function writeLog(level: LogLevel, args: unknown[]): void {
	if (isProd) {
		const entry = { timestamp: new Date().toISOString(), level, data: args.map(serializeValue) };
		const json = JSON.stringify(entry);
		if (level === 'error' || level === 'warn') {
			originalConsole.error(json);
		} else {
			originalConsole.log(json);
		}
	} else {
		const prefix = `[${new Date().toISOString()}] [${level.toUpperCase()}]`;
		switch (level) {
			case 'error':
				originalConsole.error(prefix, ...args);
				break;
			case 'warn':
				originalConsole.warn(prefix, ...args);
				break;
			case 'debug':
				originalConsole.debug(prefix, ...args);
				break;
			default:
				originalConsole.log(prefix, ...args);
		}
	}
}

export const logger = {
	debug: (...args: unknown[]) => writeLog('debug', args),
	info: (...args: unknown[]) => writeLog('info', args),
	warn: (...args: unknown[]) => writeLog('warn', args),
	error: (...args: unknown[]) => writeLog('error', args),
	log: (...args: unknown[]) => writeLog('info', args),
};

console.log = (...args) => writeLog('info', args);
console.info = (...args) => writeLog('info', args);
console.warn = (...args) => writeLog('warn', args);
console.error = (...args) => writeLog('error', args);
console.debug = (...args) => writeLog('debug', args);
