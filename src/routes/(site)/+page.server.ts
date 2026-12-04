import { isDivisible } from '#lib/utils/index.js';
import { getOrCreateFingerprint, isValidFingerprint } from '#lib/utils/fingerprints.js';
import { EVENT_NAME } from '#lib/vars/public.js';
import ENV from '#lib/vars/private.js';
const { DEBUG, DEVISION_NUM = 10 } = ENV;

export const load = async ({ cookies }) => {
	const devisionNum: number = Number(DEVISION_NUM);
	const popEvent: Record<string, string> = { id: '', authToken: '', name: '' };
	try {
		const uid = cookies.get('uid') ?? '';
		if (isValidFingerprint(uid)) {
			// Persist on first visit with cookie — don't wait for SSE
			const row = await getOrCreateFingerprint(uid);
			if (DEBUG) console.log('page.server fingerprint:', { id: row?.id, n: row?.n });
			if (row) {
				popEvent.id = String(row.n);
				popEvent.authToken = uid;
				if (isDivisible(row.n, devisionNum)) {
					popEvent.name = EVENT_NAME;
				}
			}
		}
	} catch (err) {
		console.error(err);
	}
	return { devisionNum, popEvent };
};
