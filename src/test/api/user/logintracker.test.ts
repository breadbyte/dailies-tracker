import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('#lib/server/db/index.ts', () => ({ getDbForRequest: vi.fn() }));
vi.mock('#lib/server/db/logintracker.ts', () => ({
	createLoginTracker: vi.fn(),
	getLoginTrackerForDate: vi.fn(),
	getLoginTrackers: vi.fn(),
	getUserSidecar: vi.fn()
}));

import { getDbForRequest } from '#lib/server/db/index.ts';
import {
	createLoginTracker,
	getLoginTrackerForDate,
	getUserSidecar
} from '#lib/server/db/logintracker.ts';
import { POST } from '../../../routes/api/user/[userid]/sidecar/[sidecarid]/logintracker/+server.ts';

describe('POST /api/user/[userid]/sidecar/[sidecarid]/logintracker', () => {
	beforeEach(() => {
		vi.resetAllMocks();
		vi.mocked(getDbForRequest).mockReturnValue({} as ReturnType<typeof getDbForRequest>);
		vi.mocked(getUserSidecar).mockResolvedValue({
			sidecarid: 'sidecar-1',
			userid: 'user-1',
			gameSlug: 'wuthering-waves',
			serverSlug: 'asia'
		});
	});

	it('rejects a second login for the same date', async () => {
		vi.mocked(getLoginTrackerForDate).mockResolvedValue({
			id: 'login-1',
			sidecarid: 'sidecar-1',
			date: '2026-12-07',
			time: '04:09:12'
		});

		const request = new Request('http://localhost/api/user/user-1/sidecar/sidecar-1/logintracker', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ date: '2026-12-07', time: '05:10:13' })
		});

		await expect(
			POST({
				locals: { auth: () => ({ userId: 'user-1' }) },
				params: { userid: 'user-1', sidecarid: 'sidecar-1' },
				request
			} as Parameters<typeof POST>[0])
		).rejects.toMatchObject({ status: 409 });
		expect(createLoginTracker).not.toHaveBeenCalled();
	});
});
