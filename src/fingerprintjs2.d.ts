declare module 'fingerprintjs2' {
	type Component = { key: string; value: unknown };
	const Fingerprint2: {
		get: (callback: (components: Component[]) => void) => void;
		getPromise?: () => Promise<Component[]>;
		VERSION?: string;
	};
	export default Fingerprint2;
}
