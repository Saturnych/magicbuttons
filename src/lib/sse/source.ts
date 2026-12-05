export type SseCloseContext = {
	connect: () => void;
};

export type SourceOptions = {
	headers?: Record<string, string>;
	/** Unused — kept for sveltekit-sse API compatibility. */
	cache?: boolean;
	method?: string;
	body?: BodyInit | null;
	onclose?: (ctx: SseCloseContext) => void;
	onerror?: (ctx: SseCloseContext & { error: unknown }) => void;
};

export type EventChannel = {
	subscribe: (run: (value: string) => void) => () => void;
};

export type Source = {
	close: () => void;
	select: (eventName: string) => EventChannel;
};

type ParsedEvent = { id: string; event: string; data: string };

const isBrowser = typeof window !== 'undefined';

const parseSseChunk = (chunk: string, onEvent: (message: ParsedEvent) => void): string => {
	const parts = chunk.split(/\r?\n\r?\n/);
	const rest = parts.pop() ?? '';
	for (const block of parts) {
		if (!block.trim()) continue;
		let id = '';
		let event = 'message';
		const dataLines: string[] = [];
		for (const rawLine of block.split(/\r?\n/)) {
			if (!rawLine || rawLine.startsWith(':')) continue;
			const idx = rawLine.indexOf(':');
			const field = idx === -1 ? rawLine : rawLine.slice(0, idx);
			let value = idx === -1 ? '' : rawLine.slice(idx + 1);
			if (value.startsWith(' ')) value = value.slice(1);
			switch (field) {
				case 'id':
					id = value;
					break;
				case 'event':
					event = value;
					break;
				case 'data':
					dataLines.push(value);
					break;
			}
		}
		onEvent({ id, event, data: dataLines.join('\n') });
	}
	return rest;
};

/**
 * Client SSE source over fetch (supports custom headers / POST).
 * Connection starts on first `select().subscribe`, so early events are not lost.
 */
export const source = (from: string, options: SourceOptions = {}): Source => {
	const listeners = new Map<string, Set<(value: string) => void>>();
	let closed = false;
	let started = false;
	let controller: AbortController | null = null;
	let reconnectTimer: ReturnType<typeof setTimeout> | undefined;

	const emitLocal = (eventName: string, data: string) => {
		const set = listeners.get(eventName);
		if (!set) return;
		for (const run of set) run(data);
	};

	const connect = () => {
		if (!isBrowser || closed) return;
		if (reconnectTimer) {
			clearTimeout(reconnectTimer);
			reconnectTimer = undefined;
		}
		controller?.abort();
		controller = new AbortController();
		const signal = controller.signal;

		void (async () => {
			try {
				const response = await fetch(from, {
					method: options.method ?? 'POST',
					headers: {
						Accept: 'text/event-stream',
						// Kit 3 CSRF treats missing Content-Type on POST as form-like
						'Content-Type': 'text/plain;charset=UTF-8',
						...(options.headers ?? {})
					},
					body: options.body ?? '',
					cache: 'no-store',
					// Send httpOnly `uid` cookie to /events
					credentials: 'same-origin',
					signal
				});

				if (!response.ok || !response.body) {
					throw new Error(`SSE open failed: ${response.status} ${response.statusText}`);
				}

				const reader = response.body.getReader();
				const decoder = new TextDecoder();
				let buffer = '';

				while (!closed) {
					const { done, value } = await reader.read();
					if (done) break;
					buffer += decoder.decode(value, { stream: true });
					buffer = parseSseChunk(buffer, (message) => {
						emitLocal(message.event || 'message', message.data);
					});
				}
			} catch (error) {
				if (signal.aborted || closed) return;
				options.onerror?.({ connect, error });
			}

			if (!closed) {
				reconnectTimer = setTimeout(() => {
					options.onclose?.({ connect });
				}, 500);
			}
		})();
	};

	const ensureStarted = () => {
		if (started || closed || !isBrowser) return;
		started = true;
		connect();
	};

	return {
		close() {
			closed = true;
			if (reconnectTimer) clearTimeout(reconnectTimer);
			controller?.abort();
			listeners.clear();
		},
		select(eventName: string): EventChannel {
			if (eventName.includes('\n')) {
				throw new Error(
					`The name of the event must not contain new line characters, received "${eventName}"`
				);
			}
			if (!listeners.has(eventName)) listeners.set(eventName, new Set());
			const set = listeners.get(eventName)!;

			return {
				subscribe(run) {
					set.add(run);
					ensureStarted();
					return () => {
						set.delete(run);
					};
				}
			};
		}
	};
};
