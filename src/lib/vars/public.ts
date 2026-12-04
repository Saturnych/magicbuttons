import {
	PUBLIC_APP_NAME,
	PUBLIC_APP_DOMAIN,
	PUBLIC_APP_URL,
	PUBLIC_EVENTS_URI,
	PUBLIC_EVENT_NAME
} from '$app/env/public';
import { browser, building, dev, version } from '$app/env';

export const NODE_ENV: string = dev ? 'development' : 'production';
export const DEV_MODE: boolean = !!dev;
export const DEBUG: boolean = !!dev;
export const SSR: boolean = !browser;
export const BUILDING: boolean = !!building;
export const VERSION: string = version;
export const BASE_URL: string = '/';
export const APP_NAME: string = PUBLIC_APP_NAME || 'app';
export const APP_DOMAIN: string | null = PUBLIC_APP_DOMAIN || null;
export const APP_URL: string | null = PUBLIC_APP_URL || null;
/** Empty when unset — callers must skip SSE if falsy. */
export const EVENTS_URI: string = PUBLIC_EVENTS_URI || '';
/** Empty when unset — button match must require a non-empty name. */
export const EVENT_NAME: string = PUBLIC_EVENT_NAME || '';
