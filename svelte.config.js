import adapter from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const isDev = process.env.NODE_ENV !== 'production';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter({
			// Node 24 host builds need an explicit runtime on adapter-vercel@5
			runtime: 'nodejs22.x',
			memory: 1024
		}),
		csrf: { trustedOrigins: ['*'] },
		// Nonces/hashes for Kit inline scripts — no production 'unsafe-inline' for script-src
		csp: {
			mode: 'auto',
			directives: {
				'default-src': ['self'],
				'script-src': isDev ? ['self', 'unsafe-eval', 'blob:'] : ['self'],
				// Svelte transitions inject <style>; keep unsafe-inline for styles only
				'style-src': ['self', 'unsafe-inline'],
				'img-src': ['self', 'data:'],
				'font-src': ['self', 'data:'],
				'connect-src': [
					'self',
					'https://*.supabase.co',
					'wss://*.supabase.co',
					'https://api.iconify.design',
					...(isDev ? ['ws:', 'wss:', 'http://localhost:*', 'https://localhost:*'] : [])
				],
				'frame-ancestors': ['none'],
				'base-uri': ['self'],
				'form-action': ['self']
			}
		},
		experimental: {
			remoteFunctions: true
		}
	}
};

export default config;
