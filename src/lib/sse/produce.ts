export type EmitResult = { error: Error | null };

export type Emit = (eventName: string, data: string) => EmitResult;

export type ProduceStart = (ctx: {
	emit: Emit;
}) => void | (() => void | Promise<void>) | Promise<void | (() => void | Promise<void>)>;

export type ProduceOptions = {
	/** Keepalive interval in ms (default 30_000). */
	ping?: number;
	/** Called when the client disconnects. */
	stop?: () => void | Promise<void>;
	headers?: HeadersInit;
};

const ok = (): EmitResult => ({ error: null });
const fail = (error: unknown): EmitResult => ({
	error: error instanceof Error ? error : new Error(String(error))
});

/**
 * Create an SSE Response and emit multiple named events.
 * API-compatible with `produce()` from sveltekit-sse, without hop-by-hop `Connection`.
 */
export const produce = (start: ProduceStart, options: ProduceOptions = {}): Response => {
	const { ping = 30_000, stop, headers } = options;
	const encoder = new TextEncoder();

	let connected = false;
	let id = 1;
	let stopInline: (() => void | Promise<void>) | undefined;
	let pingTimer: ReturnType<typeof setInterval> | undefined;
	let cleaned = false;
	let streamController: ReadableStreamDefaultController<Uint8Array> | undefined;
	let cleanupPromise: Promise<void> | undefined;

	const cleanup = (): Promise<void> => {
		if (cleanupPromise) return cleanupPromise;

		cleanupPromise = (async () => {
			if (cleaned) return;
			cleaned = true;

			// Stop keepalive first so no further emit() runs from the interval
			if (pingTimer) {
				clearInterval(pingTimer);
				pingTimer = undefined;
			}

			connected = false;

			try {
				streamController?.close();
			} catch {
				/* already closed */
			}

			if (stop) await stop();
			if (stopInline) await stopInline();
		})();

		return cleanupPromise;
	};

	const stream = new ReadableStream<Uint8Array>({
		async start(controller) {
			streamController = controller;
			connected = true;

			const emit: Emit = (eventName, data) => {
				if (cleaned || !connected) {
					return fail(new Error('Client disconnected from the stream.'));
				}
				if (typeof eventName !== 'string') {
					return fail(
						new Error(`Event name must of type \`string\`, received \`${typeof eventName}\`.`)
					);
				}
				if (typeof data !== 'string') {
					return fail(
						new Error(`Event data must of type \`string\`, received \`${typeof data}\`.`)
					);
				}
				if (eventName.includes('\n')) {
					return fail(
						new Error(`Event name must not contain new line characters, received "${eventName}".`)
					);
				}
				try {
					controller.enqueue(encoder.encode(`id: ${id}\nevent: ${eventName}\n`));
					for (const line of data.split('\n')) {
						controller.enqueue(encoder.encode(`data: ${line}\n`));
					}
					controller.enqueue(encoder.encode('\n'));
					id += 1;
					return ok();
				} catch (e) {
					return fail(e);
				}
			};

			pingTimer = setInterval(() => {
				const { error } = emit('ping', '');
				if (error) {
					if (pingTimer) {
						clearInterval(pingTimer);
						pingTimer = undefined;
					}
					void cleanup();
				}
			}, ping);

			try {
				const started = await start({ emit });
				if (typeof started === 'function') stopInline = started;
			} catch (e) {
				console.error('SSE produce start error:', e);
				await cleanup();
			}
		},
		cancel() {
			return cleanup();
		}
	});

	return new Response(stream, {
		headers: {
			'Cache-Control': 'no-store',
			'Content-Type': 'text/event-stream',
			'X-Accel-Buffering': 'no',
			...Object.fromEntries(new Headers(headers).entries())
		}
	});
};
