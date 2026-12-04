import adapter from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter({
			// Node 24 host builds need an explicit runtime on adapter-vercel@5
			runtime: 'nodejs22.x',
			memory: 1024
		}),
		// csrf.checkOrigin is deprecated; trustedOrigins: true mirrors previous allow-all
		csrf: { trustedOrigins: ['*'] },
		experimental: {
			remoteFunctions: true
		}
	}
};

export default config;
