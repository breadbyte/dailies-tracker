import { error } from '@sveltejs/kit';

type AuthLocals = {
	auth: () => { userId: string | null };
};

export function requireUserId(locals: AuthLocals, requestedUserId?: string) {
	const userId = locals.auth().userId;
	if (!userId) throw error(401, 'Unauthorized');
	if (requestedUserId !== undefined && requestedUserId !== userId) {
		throw error(403, 'Forbidden');
	}

	return userId;
}
