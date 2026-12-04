import { createClient } from '@supabase/supabase-js';
import ENV from '$lib/vars/private';

const {
	APP_NAME,
	PRIVATE_SUPABASE_URL,
	PRIVATE_SUPABASE_KEY,
	PRIVATE_SUPABASE_SERVICE_ROLE_KEY
} = ENV;

const DB_SCHEMA = 'public';

export const supabaseCreateClient = (schema: string = DB_SCHEMA) => {
	const options = {
		db: { schema },
		headers: { 'x-app-name': APP_NAME },
		auth: {
			autoRefreshToken: true,
			persistSession: true,
			detectSessionInUrl: true
		}
	};
	return createClient(PRIVATE_SUPABASE_URL, PRIVATE_SUPABASE_KEY, options);
};

export const supabaseClient = supabaseCreateClient();

/** Server-only client. Never import this into browser code. */
export const supabaseAdminClient = createClient(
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
