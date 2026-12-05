import { spawnSync } from 'node:child_process';
import path from 'node:path';

/**
 * The GitHub job runs `npx playwright test` and does not invoke Vitest itself.
 * Spawn the unit suite in a child process so a failure fails the job, without
 * importing Vitest into Playwright's loader (that throws outside `vitest run`).
 */
export default function globalSetup(): void {
	const vitest = path.join(process.cwd(), 'node_modules', 'vitest', 'vitest.mjs');
	const result = spawnSync(process.execPath, [vitest, 'run'], {
		cwd: process.cwd(),
		stdio: 'inherit',
		env: process.env
	});

	if (result.status !== 0) {
		const reason = result.status ?? result.signal ?? 'unknown';
		throw new Error(`Unit tests failed with exit code ${reason}`);
	}
}
