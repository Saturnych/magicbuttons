export type BrowserTheme = 'light' | 'dark' | 'system' | null;

export type VisitorInfo = {
	id: string;
	fingerprint: string;
	name: string;
};

export type SseClient = {
	token: string;
	func: () => void;
};
