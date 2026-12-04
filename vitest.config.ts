import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
	test: {
		name: 'unit',
		include: ['test/unit/**/*.{test,spec}.ts'],
		environment: 'node',
		globals: false
	},
	resolve: {
		alias: {
			'#lib': path.resolve('./src/lib'),
			$lib: path.resolve('./src/lib')
		}
	}
});
