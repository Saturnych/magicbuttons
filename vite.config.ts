import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import mkcert from 'vite-plugin-mkcert';
import crossOriginIsolation from 'vite-plugin-cross-origin-isolation';
import devtoolsJson from 'vite-plugin-devtools-json';
import pkg from './package.json' with { type: 'json' };

const isDev = process.env.NODE_ENV !== 'production';

const connectSrc = [
	'self',
	'https://*.supabase.co',
	'wss://*.supabase.co',
	'https://api.iconify.design',
	...(isDev ? (['ws:', 'wss:', 'http://localhost:*', 'https://localhost:*'] as const) : [])
] as const;

export default defineConfig({
	plugins: [
		sveltekit({
			preprocess: vitePreprocess(),
			adapter: adapter({
				runtime: 'nodejs24.x',
				memory: 1024
			}),
			csrf: { trustedOrigins: [] },
			csp: {
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					'script-src': isDev ? ['self', 'unsafe-eval', 'blob:'] : ['self'],
					'style-src': ['self', 'unsafe-inline'],
					'img-src': ['self', 'data:'],
					'font-src': ['self', 'data:'],
					'connect-src': [...connectSrc],
					'frame-ancestors': ['none'],
					'base-uri': ['self'],
					'form-action': ['self']
				}
			}
		}),
		tailwindcss(),
		mkcert(),
		crossOriginIsolation(),
		devtoolsJson()
	],
	server: {
		proxy: {}
	},
	optimizeDeps: {},
	define: {
		__NAME__: `"${pkg.name}"`,
		__TITLE__: `"${pkg.title}"`,
		__DESC__: `"${pkg.description}"`,
		__HOMEPAGE__: `"${pkg.homepage}"`,
		__REPO__: `"${pkg.repository?.url}"`,
		__AUTHORNAME__: `"${pkg.author?.name}"`,
		__AUTHOREMAIL__: `"${pkg.author?.email}"`
	}
});
