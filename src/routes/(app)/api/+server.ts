import type { ServerLoadEvent, RequestHandler, Response } from '@sveltejs/kit';
import { returnJson } from '#lib/utils/index.js';

export const GET: RequestHandler = async (event: ServerLoadEvent): Response =>
	returnJson({ error: true }, 400, 'Wrong Credentials', false);
