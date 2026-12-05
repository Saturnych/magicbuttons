import type { SseClient } from '#lib/types.js';

/**
 * In-memory SSE subscribers for this isolate only.
 * Not shared across Vercel instances — see README “SSE on Vercel”.
 */
export const clients = new Map<string, SseClient>();
