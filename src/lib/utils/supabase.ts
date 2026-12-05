import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import ENV from '#lib/vars/private.js';

const DB_SCHEMA = 'public';
const assertRequiredSupabaseEnv = () => {
	const { PRIVATE_SUPABASE_URL, PRIVATE_SUPABASE_KEY, PRIVATE_SUPABASE_SERVICE_ROLE_KEY } = ENV;
	if (!PRIVATE_SUPABASE_URL || !PRIVATE_SUPABASE_KEY || !PRIVATE_SUPABASE_SERVICE_ROLE_KEY) {
		throw new Error('Missing required Supabase environment variables');
	}
};
assertRequiredSupabaseEnv();

export const supabaseCreateClient = (schema: string = DB_SCHEMA) => {
	const {
		APP_NAME,
		PRIVATE_SUPABASE_URL,
		PRIVATE_SUPABASE_KEY
	} = ENV;

	if (!PRIVATE_SUPABASE_URL || !PRIVATE_SUPABASE_KEY) {
		throw new Error('Missing PRIVATE_SUPABASE_URL or PRIVATE_SUPABASE_KEY');
	}

return createClient(PRIVATE_SUPABASE_URL, PRIVATE_SUPABASE_KEY, {
		db: { schema },
		global: { headers: { 'x-app-name': APP_NAME } },
		auth: {
			autoRefreshToken: true,
			persistSession: true,
			detectSessionInUrl: true
		}
	});
};

export const supabaseClient: SupabaseClient = supabaseCreateClient() as SupabaseClient;

const { PRIVATE_SUPABASE_URL, PRIVATE_SUPABASE_SERVICE_ROLE_KEY } = ENV;
if (!PRIVATE_SUPABASE_URL || !PRIVATE_SUPABASE_SERVICE_ROLE_KEY) {
	throw new Error('Missing PRIVATE_SUPABASE_URL or PRIVATE_SUPABASE_SERVICE_ROLE_KEY');
}

/** Server-only admin client. Never import into browser code. */
export const supabaseAdminClient: SupabaseClient = createClient(
	PRIVATE_SUPABASE_URL,
	PRIVATE_SUPABASE_SERVICE_ROLE_KEY,
	{
		db: { schema: DB_SCHEMA },
		auth: {
			autoRefreshToken: false,
			persistSession: false,
			detectSessionInUrl: false
		}
	}
);

/** Compatibility wrappers around eager clients. */
export const getSupabaseClient = (): SupabaseClient => supabaseClient;
export const getSupabaseAdminClient = (): SupabaseClient => supabaseAdminClient;
