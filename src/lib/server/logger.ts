import pino from 'pino';

import { LOG_LEVEL } from '$app/env/private';

type LogContext = Record<string, unknown>;

const baseLogger = pino({
	level: LOG_LEVEL || 'info',

	transport: {
		target: 'pino-pretty',
		options: {
			colorize: true,
			ignore: 'pid,hostname',
			translateTime: 'SYS:yyyy-mm-dd HH:MM:ss',
			messageFormat: '{msg}',
			customColors: 'info:blue,warn:yellow,error:red,debug:gray'
		}
	}
});

export function formatDuration(ms: number) {
	const totalSeconds = Math.floor(ms / 1000);
	const days = Math.floor(totalSeconds / 86400);
	const hours = Math.floor((totalSeconds % 86400) / 3600);
	const minutes = Math.floor((totalSeconds % 3600) / 60);
	const seconds = totalSeconds % 60;
	return `${days}d ${hours}h ${minutes}m ${seconds}s`;
}

export const createLogger = (context: LogContext = {}) => {
	const child = baseLogger.child(context);

	return {
		info: (obj: LogContext | string, msg?: string) => {
			if (typeof obj === 'string') {
				return child.info(obj);
			}
			return child.info(obj, msg);
		},

		warn: (obj: LogContext | string, msg?: string) => {
			if (typeof obj === 'string') {
				return child.warn(obj);
			}
			return child.warn(obj, msg);
		},

		error: (obj: LogContext | string, msg?: string) => {
			if (typeof obj === 'string') {
				return child.error(obj);
			}
			return child.error(obj, msg);
		},

		debug: (obj: LogContext | string, msg?: string) => {
			if (typeof obj === 'string') {
				return child.debug(obj);
			}
			return child.debug(obj, msg);
		},

		child: (ctx: LogContext = {}) => createLogger({ ...context, ...ctx })
	};
};

// global logger
export const logger = createLogger();
