import { describe, expect, it } from 'vitest';
import { requireUserId } from './auth';

function captureError(callback: () => void) {
	try {
		callback();
	} catch (error) {
		return error;
	}

	throw new Error('Expected callback to throw');
}

describe('requireUserId', () => {
	it('returns the authenticated Clerk user ID', () => {
		expect(requireUserId({ auth: () => ({ userId: 'user_123' }) })).toBe('user_123');
	});

	it('rejects unauthenticated requests', () => {
		expect(captureError(() => requireUserId({ auth: () => ({ userId: null }) }))).toMatchObject({
			status: 401,
			body: { message: 'Unauthorized' }
		});
	});

	it('rejects requests for another user', () => {
		expect(
			captureError(() => requireUserId({ auth: () => ({ userId: 'user_123' }) }, 'user_456'))
		).toMatchObject({
			status: 403,
			body: { message: 'Forbidden' }
		});
	});
});
