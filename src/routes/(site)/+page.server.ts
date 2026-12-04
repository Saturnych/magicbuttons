import { isDivisible } from '$lib/utils';
import { findFingerprint, isValidFingerprint } from '$lib/utils/fingerprints';
import { EVENT_NAME } from '$lib/vars/public';
import ENV from '$lib/vars/private';
const { DEBUG, DEVISION_NUM = 10 } = ENV;

export const load = async ({ cookies }) => {
	const devisionNum: number = Number(DEVISION_NUM);
	const popEvent: Record<string, string> = { id: '', authToken: '', name: '' };
	try {
		const uid = cookies.get('uid') ?? '';
		if (isValidFingerprint(uid)) {
			const row = await findFingerprint(uid);
			if (DEBUG) console.log('page.server fingerprint id:', row?.id ?? null);
			if (row && isDivisible(row.id, devisionNum)) {
				popEvent.id = String(row.id);
				popEvent.authToken = uid;
				popEvent.name = EVENT_NAME;
			}
		}
	} catch (err) {
		console.error(err);
	}
	return { devisionNum, popEvent };
};
