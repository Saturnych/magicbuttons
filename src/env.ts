import { defineEnvVars } from '@sveltejs/kit/env';

const required = (name: string) => (value: string | undefined) => {
	if (!value) throw new Error(`${name} is required`);
	return value;
};

const optional = (fallback = '') => (value: string | undefined) => value ?? fallback;

/**
 * Kit 3 explicit env declarations (also keeps `$env/*` legacy modules working).
 * Values still come from `.env` / process.env.
 */
export const variables = defineEnvVars({
	PRIVATE_SUPABASE_URL: { schema: required('PRIVATE_SUPABASE_URL') },
	PRIVATE_SUPABASE_KEY: { schema: required('PRIVATE_SUPABASE_KEY') },
	PRIVATE_SUPABASE_SERVICE_ROLE_KEY: {
		schema: required('PRIVATE_SUPABASE_SERVICE_ROLE_KEY')
	},
	PRIVATE_ENCRYPT_SALT: { schema: optional() },
	PRIVATE_ENCRYPT_KEY: { schema: optional() },
	PRIVATE_TOKEN_SECRET: { schema: optional() },
	PRIVATE_TOKEN_EMAIL: { schema: optional() },
	PRIVATE_VERCEL_APP_NAME: { schema: optional() },
	PRIVATE_VERCEL_TEAM_SLUG: { schema: optional() },
	PRIVATE_VERCEL_TEAM_ID: { schema: optional() },
	PRIVATE_VERCEL_USER_ID: { schema: optional() },
	PRIVATE_VERCEL_PROJECT_ID: { schema: optional() },
	PRIVATE_VERCEL_TOKEN: { schema: optional() },

	PUBLIC_APP_NAME: { public: true, schema: optional('app') },
	PUBLIC_APP_DOMAIN: { public: true, schema: optional() },
	PUBLIC_APP_URL: { public: true, schema: optional() },
	PUBLIC_EVENTS_URI: { public: true, schema: optional() },
	PUBLIC_EVENT_NAME: { public: true, schema: optional() }
});
