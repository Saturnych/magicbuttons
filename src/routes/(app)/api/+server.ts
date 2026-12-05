import type { RequestHandler } from '@sveltejs/kit';
import { returnJson } from '#lib/utils/index.js';

export const GET: RequestHandler = async () =>
	returnJson({ error: true }, 400, 'Wrong Credentials', false);
