// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		interface Platform {
			env: Env & { CLERK_WEBHOOK_SIGNING_SECRET?: string };
			cf: CfProperties;
			ctx: ExecutionContext;
		}
	}
}

export {};
