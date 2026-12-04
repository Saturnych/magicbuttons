/**
 * sveltekit-sse sets `Connection: keep-alive` on SSE Responses.
 * Node 24+ (Fetch/undici) rejects that hop-by-hop header and prints:
 *   UnsupportedWarning: The provided connection header is not valid...
 * Strip it after install. SSE still works; keep-alive is the HTTP/1.1 default.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const file = join(process.cwd(), 'node_modules', 'sveltekit-sse', 'dist', 'produce.js');

if (!existsSync(file)) {
	console.warn('patch-sveltekit-sse: produce.js not found, skip');
	process.exit(0);
}

const src = readFileSync(file, 'utf8');
const next = src.replace(/[ \t]*'Connection':\s*'keep-alive',?\r?\n/, '');

if (src === next) {
	console.log('patch-sveltekit-sse: already patched or pattern missing');
} else {
	writeFileSync(file, next);
	console.log('patch-sveltekit-sse: removed Connection keep-alive header');
}
