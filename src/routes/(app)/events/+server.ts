import type { RequestHandler } from '@sveltejs/kit';
import { clients } from '#lib/clients.js';
import { produce } from '#lib/sse/index.js';
import { isDivisible, returnJson } from '#lib/utils/index.js';
import { getOrCreateFingerprint, isValidFingerprint } from '#lib/utils/fingerprints.js';
import { enforceRateLimit, SSE_RATE } from '#lib/utils/rate-limit.js';
import { EVENT_NAME } from '#lib/vars/public.js';
import ENV from '#lib/vars/private.js';
const { DEBUG, DEVISION_NUM = 10 } = ENV;

/** Long-lived SSE on Vercel Fluid Compute */
export const config = {
	maxDuration: 300
};

const getAuthToken = (request: Request): string =>
	(request.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();

const redact = (token: string): string =>
	token.length <= 8 ? '********' : `${token.slice(0, 4)}…${token.slice(-4)}`;

const getTime = () => Math.round(Date.now() / 1000);

export const POST: RequestHandler = (event) => {
	const limited = enforceRateLimit(event, 'sse', SSE_RATE);
	if (limited) return limited;

	try {
		return produce(
			async function start({ emit }) {
				const emitAction = (name: string, value: string): void => {
					const { error } = emit(name, value);
					if (error) {
						emit('log', `${getTime()}: ${error.message}`);
					}
				};

				const devisionNum: number = Number(DEVISION_NUM);
				const authToken = getAuthToken(event.request);
				const eventData: { id?: number; authToken: string; name: string } = {
					authToken: '',
					name: ''
				};

				if (!isValidFingerprint(authToken)) {
					emit('log', `${getTime()}: SSE client authToken invalid or missing.`);
					return function stop() {
						console.error('auth error: invalid fingerprint token');
					};
				}

				const row = await getOrCreateFingerprint(authToken);
				if (!row) {
					emit('log', `${getTime()}: fingerprint upsert failed for ${redact(authToken)}`);
					return function stop() {
						console.error('fingerprint error:');
					};
				}

				eventData.id = row.n;
				eventData.authToken = authToken;
				if (isDivisible(row.n, devisionNum)) {
					eventData.name = EVENT_NAME;
				}

				if (DEBUG) console.log('SSE eventData:', { ...eventData, authToken: redact(authToken) });
				emitAction('event', JSON.stringify(eventData));

				clients.set(authToken, {
					token: authToken,
					func: () => emitAction('token', authToken)
				});

				emit('log', `${getTime()}: SSE client ${redact(authToken)} connected.`);
				if (DEBUG) {
					console.log(`SSE client ${redact(authToken)} connected.`);
					console.log('SSE clients size:', clients.size);
				}

				const client = clients.get(authToken);
				if (client?.token) client.func();
			},
			{
				ping: 4000,
				stop() {
					const authToken = getAuthToken(event.request);
					if (!authToken) return;
					if (DEBUG) console.log(`SSE client ${redact(authToken)} disconnected.`);
					clients.delete(authToken);
					if (DEBUG) console.log('SSE clients size:', clients.size);
				}
			}
		);
	} catch (e) {
		console.error(e);
		return returnJson({ error: true }, 500, 'Server Error', false);
	}
};

export const GET: RequestHandler = async () => {
	return returnJson({ error: true }, 405, 'Method Not Allowed', false);
};
