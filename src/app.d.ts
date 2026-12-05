// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces

declare global {
	const __NAME__: string;
	const __TITLE__: string;
	const __DESC__: string;
	const __HOMEPAGE__: string;
	const __REPO__: string;
	const __AUTHORNAME__: string;
	const __AUTHOREMAIL__: string;

	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
