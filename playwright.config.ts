import { defineConfig } from '@playwright/test';

export default defineConfig({
	// Browser tests only. Unit tests are Vitest files; Playwright loads them too
	// unless testDir is narrowed, and its loader cannot execute vitest's describe.
	testDir: './test/e2e',
	// CI invokes `npx playwright test` only. Run the Vitest suite first so those
	// tests still execute and still fail this job.
	globalSetup: './test/global-setup.ts',
	// Give failing tests 3 retry attempts
	retries: 3
});
