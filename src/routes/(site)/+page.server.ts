import {
	getDivisionNum,
	isValidFingerprint,
	shouldShowButton
} from '#lib/utils/fingerprints.js';
import ENV from '#lib/vars/private.js';
const { DEBUG } = ENV;

export const load = async ({ cookies }) => {
	const devisionNum = getDivisionNum();
	const popEvent: Record<string, string> = { id: '', authToken: '', name: '' };
	try {
		const uid = cookies.get('uid') ?? '';
		if (isValidFingerprint(uid)) {
			const decision = await shouldShowButton(uid);
			if (DEBUG) console.log('page.server fingerprint:', { id: decision?.row.id, n: decision?.row.n });
			if (decision) {
				popEvent.id = String(decision.row.n);
				popEvent.authToken = uid;
				popEvent.name = decision.name;
			}
		}
	} catch (err) {
		console.error(err);
	}
	return { devisionNum, popEvent };
};
