<!-- todo: button to tag dailies for today as completed -->
<!-- todo: sidecar features (custom timers, resource timers) -->
<!-- optional addtl features: universal sidecar features -->

<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';
	import { preferences } from '#lib/preferences.svelte.js';

	let { data }: PageProps = $props();
	type GameServer = PageProps['data']['gameServers'][number];
	type LoginEntry = { id: string; date: string; time: string };
	type ServerLoginTracker = { sidecarid: string; entries: LoginEntry[] };

	const collectionStorageKey = 'dailies-tracker:game-servers';
	const pageSize = 18;

	let search = $state('');
	let savedKeys = $state<string[]>([]);
	let visibleCount = $state(pageSize);
	let loginPending = $state<string[]>([]);
	let loginMessages = $state<Record<string, string>>({});
	let loginEntryOverrides = $state<Record<string, ServerLoginTracker>>({});
	const loginEntries = $derived({ ...data.loginEntries, ...loginEntryOverrides });
	let clientToday = $state<string | null>(null);
	const today = $derived(clientToday ?? data.today);
	const gameLoginKey = (server: Pick<GameServer, 'gameSlug' | 'serverSlug'>) =>
		`${server.gameSlug}|${server.serverSlug}`;
	let previousLoginEntries: typeof data.loginEntries | undefined;

	$effect(() => {
		const currentLoginEntries = data.loginEntries;
		if (currentLoginEntries !== previousLoginEntries) {
			previousLoginEntries = currentLoginEntries;
			loginEntryOverrides = {};
		}
	});

	const sortedServers = $derived(data.gameServers);
	const gameServersByKey = $derived(
		new Map(sortedServers.map((server) => [`${server.game}|${server.server}`, server]))
	);
	const gameServersBySlug = $derived(new Map(sortedServers.map((server) => [server.ref, server])));
	const gameServerKey = (server: Pick<GameServer, 'game' | 'server'>) =>
		`${server.game}|${server.server}`;
	const savedServers = $derived(
		savedKeys.flatMap((key) => {
			const server = gameServersByKey.get(key);
			return server ? [server] : [];
		})
	);
	const filteredServers = $derived.by(() => {
		const query = search.trim().toLocaleLowerCase();
		return sortedServers.filter(
			(server) =>
				!savedKeys.includes(gameServerKey(server)) &&
				(!query ||
					`${server.game} ${server.menuName ?? ''} ${server.server} ${server.regions?.join(' ') ?? ''}`
						.toLocaleLowerCase()
						.includes(query))
		);
	});
	const visibleServers = $derived(filteredServers.slice(0, visibleCount));

	onMount(() => {
		const interval = setInterval(() => {
			now = Date.now();
			clientToday = localDate(new Date(now));
		}, 1000);
		clientToday = localDate(new Date());
		clientTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
		let cachedKeys: string[] = [];
		const stored = localStorage.getItem(collectionStorageKey);
		if (stored) {
			try {
				const parsed: unknown = JSON.parse(stored);
				if (!Array.isArray(parsed) || !parsed.every((key) => typeof key === 'string')) {
					console.error('Saved game server collection has an invalid format.');
				} else {
					cachedKeys = [...new Set(parsed)].filter((key) => gameServersByKey.has(key));
				}
			} catch (cause) {
				console.error('Could not read the saved game server collection.', cause);
			}
		}

		savedKeys = cachedKeys;
		if (data.userId) {
			if (data.serverCollection !== null) {
				savedKeys = data.serverCollection.flatMap((slug) => {
					const server = gameServersBySlug.get(slug);
					return server ? [gameServerKey(server)] : [];
				});
				cacheCollection();
			} else {
				persistCollection();
			}
		}

		return () => clearInterval(interval);
	});

	function updateCollection(server: GameServer, add: boolean) {
		const key = gameServerKey(server);
		savedKeys = add
			? [...new Set([...savedKeys, key])]
			: savedKeys.filter((savedKey) => savedKey !== key);
		cacheCollection();
		if (data.userId) persistCollection();
	}

	function cacheCollection() {
		try {
			localStorage.setItem(collectionStorageKey, JSON.stringify(savedKeys));
		} catch (cause) {
			console.error('Could not save the game server collection.', cause);
		}
	}

	let pendingCollectionSave = Promise.resolve();

	function persistCollection() {
		const collectionSlugs = savedKeys.flatMap((key) => {
			const server = gameServersByKey.get(key);
			return server ? [server.ref] : [];
		});
		pendingCollectionSave = pendingCollectionSave
			.then(async () => {
				const response = await fetch('/api/user/collection', {
					method: 'PUT',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ collectionSlugs })
				});
				if (!response.ok) {
					throw new Error(`Saving the server collection failed with status ${response.status}.`);
				}
			})
			.catch((cause) => {
				console.error('Could not save the server collection to your account.', cause);
			});
	}

	function localDate(date: Date) {
		return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
			date.getDate()
		).padStart(2, '0')}`;
	}

	function isLoginEntry(value: unknown): value is LoginEntry {
		return (
			typeof value === 'object' &&
			value !== null &&
			'id' in value &&
			typeof value.id === 'string' &&
			'date' in value &&
			typeof value.date === 'string' &&
			'time' in value &&
			typeof value.time === 'string'
		);
	}

	async function logInToday(server: GameServer) {
		const userId = data.userId;
		const key = gameLoginKey(server);
		if (!userId || loginPending.includes(key)) return;
		if (loginEntries[key]?.entries.some((entry) => entry.date === today)) {
			loginMessages = { ...loginMessages, [key]: 'Login already recorded for today.' };
			return;
		}

		loginPending = [...loginPending, key];
		loginMessages = { ...loginMessages, [key]: '' };
		const now = new Date();
		const date = localDate(now);
		const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(
			2,
			'0'
		)}:${String(now.getSeconds()).padStart(2, '0')}`;

		try {
			let sidecarid = loginEntries[key]?.sidecarid;
			if (!sidecarid) {
				const sidecarResponse = await fetch(`/api/user/${encodeURIComponent(userId)}/sidecar`, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ gameSlug: server.gameSlug, serverSlug: server.serverSlug })
				});
				if (!sidecarResponse.ok) {
					throw new Error(
						`Preparing the login tracker failed with status ${sidecarResponse.status}.`
					);
				}
				const sidecarBody: unknown = await sidecarResponse.json();
				if (
					typeof sidecarBody !== 'object' ||
					sidecarBody === null ||
					!('sidecarid' in sidecarBody) ||
					typeof sidecarBody.sidecarid !== 'string'
				) {
					throw new Error('Preparing the login tracker returned an invalid response.');
				}
				sidecarid = sidecarBody.sidecarid;
			}

			const loginResponse = await fetch(
				`/api/user/${encodeURIComponent(userId)}/sidecar/${encodeURIComponent(
					sidecarid
				)}/logintracker`,
				{
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ date, time })
				}
			);
			if (loginResponse.status === 409) {
				const refreshResponse = await fetch(
					`/api/user/${encodeURIComponent(userId)}/sidecar/${encodeURIComponent(
						sidecarid
					)}/logintracker`
				);
				if (!refreshResponse.ok) {
					throw new Error(`Refreshing today's login failed with status ${refreshResponse.status}.`);
				}
				const refreshedEntries: unknown = await refreshResponse.json();
				if (!Array.isArray(refreshedEntries) || !refreshedEntries.every(isLoginEntry)) {
					throw new Error("Refreshing today's login returned an invalid response.");
				}
				loginEntryOverrides = {
					...loginEntryOverrides,
					[key]: { sidecarid, entries: refreshedEntries }
				};
				loginMessages = { ...loginMessages, [key]: 'Login already recorded for today.' };
				return;
			}
			if (!loginResponse.ok) {
				throw new Error(`Saving today's login failed with status ${loginResponse.status}.`);
			}

			const createdEntry: unknown = await loginResponse.json();
			if (!isLoginEntry(createdEntry)) {
				throw new Error('Saving today’s login returned an invalid response.');
			}
			loginEntryOverrides = {
				...loginEntryOverrides,
				[key]: {
					sidecarid,
					entries: [...(loginEntries[key]?.entries ?? []), createdEntry]
				}
			};
			loginMessages = { ...loginMessages, [key]: 'Login recorded for today.' };
		} catch (cause) {
			loginMessages = {
				...loginMessages,
				[key]: cause instanceof Error ? cause.message : 'Could not record this login.'
			};
		} finally {
			loginPending = loginPending.filter((pendingKey) => pendingKey !== key);
		}
	}

	async function removeLoginToday(server: GameServer) {
		const userId = data.userId;
		const key = gameLoginKey(server);
		const tracker = loginEntries[key];
		const entry = tracker?.entries.find((record) => record.date === today);
		if (!userId || !tracker?.sidecarid || !entry || loginPending.includes(key)) return;

		loginPending = [...loginPending, key];
		loginMessages = { ...loginMessages, [key]: '' };
		try {
			const response = await fetch(
				`/api/user/${encodeURIComponent(userId)}/sidecar/${encodeURIComponent(
					tracker.sidecarid
				)}/logintracker/${encodeURIComponent(entry.id)}`,
				{ method: 'DELETE' }
			);
			if (!response.ok) {
				throw new Error(`Removing today's login failed with status ${response.status}.`);
			}
			loginEntryOverrides = {
				...loginEntryOverrides,
				[key]: {
					...tracker,
					entries: tracker.entries.filter((record) => record.id !== entry.id)
				}
			};
			loginMessages = { ...loginMessages, [key]: "Today's login was removed." };
		} catch (cause) {
			loginMessages = {
				...loginMessages,
				[key]: cause instanceof Error ? cause.message : "Could not remove today's login."
			};
		} finally {
			loginPending = loginPending.filter((pendingKey) => pendingKey !== key);
		}
	}

	function formatRegions(server: GameServer) {
		return (
			server.regions?.map((region) => region.toUpperCase()).join(' · ') ?? 'Region not specified'
		);
	}

	// Live clock: one shared ticker drives every card
	let now = $state(Date.now());

	type Urgency = 'calm' | 'soon' | 'near' | 'imminent';

	const urgencyClasses: Record<Urgency, string> = {
		calm: 'bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-800',
		soon: 'bg-yellow-50 text-yellow-800 ring-yellow-200 dark:bg-yellow-950 dark:text-yellow-200 dark:ring-yellow-800',
		near: 'bg-orange-100 text-orange-900 ring-orange-300 dark:bg-orange-950 dark:text-orange-200 dark:ring-orange-800',
		imminent:
			'bg-red-100 text-red-900 ring-red-300 motion-safe:animate-pulse dark:bg-red-950 dark:text-red-200 dark:ring-red-800'
	};

	const formatters = $derived.by(() => {
		const timeZones = data.gameServers
			.map((server) => (server.resetAt === 'utc' ? 'UTC' : server.serverTimezone))
			.filter((timeZone, index, all) => all.indexOf(timeZone) === index);
		return Object.fromEntries(
			timeZones.map((timeZone) => [
				timeZone,
				new Intl.DateTimeFormat('en-GB', {
					timeZone,
					hour: '2-digit',
					minute: '2-digit',
					second: '2-digit',
					hourCycle: 'h23'
				})
			])
		);
	});

	function getFormatter(timeZone: string) {
		const formatter = formatters[timeZone];
		if (!formatter) throw new Error(`No date formatter configured for ${timeZone}.`);
		return formatter;
	}

	function formatCountdown(totalSeconds: number) {
		const pad = (n: number) => String(n).padStart(2, '0');
		const h = Math.floor(totalSeconds / 3600);
		const m = Math.floor((totalSeconds % 3600) / 60);
		const s = totalSeconds % 60;
		return `${pad(h)}:${pad(m)}:${pad(s)}`;
	}

	function getClockStatus(server: GameServer, nowMs: number) {
		const timeZone = server.resetAt === 'utc' ? 'UTC' : server.serverTimezone;
		const parts = getFormatter(timeZone).formatToParts(nowMs);
		const part = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);

		const hour = part('hour') % 24;
		const minute = part('minute');
		const second = part('second');
		const secondsNow = hour * 3600 + minute * 60 + second;

		const [resetHour, resetMinute] = server.reset.split(':').map(Number);
		let remaining = resetHour * 3600 + resetMinute * 60 - secondsNow;
		if (remaining <= 0) remaining += 86400; // next reset is tomorrow

		const urgency: Urgency =
			remaining <= 15 * 60
				? 'imminent'
				: remaining <= 60 * 60
					? 'near'
					: remaining <= 3 * 3600
						? 'soon'
						: 'calm';

		const pad = (n: number) => String(n).padStart(2, '0');
		return {
			timeZone,
			time: `${pad(hour)}:${pad(minute)}:${pad(second)}`,
			countdown: formatCountdown(remaining),
			urgency
		};
	}

	let clientTimeZone = $state<string | null>(null);
	const clientFormatter = $derived(
		clientTimeZone
			? new Intl.DateTimeFormat('en-GB', {
					timeZone: clientTimeZone,
					hour: '2-digit',
					minute: '2-digit',
					...(preferences.timeFormat === '12h' ? { hour12: true } : { hourCycle: 'h23' })
				})
			: null
	);

	function getClientReset(server: GameServer, nowMs: number) {
		const serverTimeZone = server.resetAt === 'utc' ? 'UTC' : server.serverTimezone;
		if (!clientTimeZone || !clientFormatter) {
			return { time: server.reset, timeZone: serverTimeZone };
		}

		const status = getClockStatus(server, nowMs);
		const [h, m, s] = status.countdown.split(':').map(Number);
		const remainingSeconds = h * 3600 + m * 60 + s;
		let resetMs = Math.floor(nowMs / 1000) * 1000 + remainingSeconds * 1000;

		const serverParts = getFormatter(serverTimeZone).formatToParts(resetMs);
		const serverHour = Number(serverParts.find((p) => p.type === 'hour')?.value ?? 0) % 24;
		const serverMinute = Number(serverParts.find((p) => p.type === 'minute')?.value ?? 0);
		const [targetHour, targetMinute] = server.reset.split(':').map(Number);
		let diffMinutes = targetHour * 60 + targetMinute - (serverHour * 60 + serverMinute);
		if (diffMinutes > 720) diffMinutes -= 1440;
		if (diffMinutes < -720) diffMinutes += 1440;
		resetMs += diffMinutes * 60_000;

		return {
			time: clientFormatter.format(resetMs),
			timeZone: clientTimeZone
		};
	}
</script>

{#snippet serverClock(server: GameServer)}
	{@const status = getClockStatus(server, now)}
	<div
		class="flex items-center justify-between gap-3 rounded-xl px-3 py-2 ring-1 transition-colors duration-500 {urgencyClasses[
			status.urgency
		]}"
		role="timer"
		aria-label={`Resets in ${status.countdown} (${status.timeZone}).`}
	>
		<div class="leading-tight">
			<p class="font-mono text-base font-semibold tabular-nums">{status.countdown}</p>
			<p class="text-xs opacity-75">{status.timeZone}</p>
		</div>
	</div>
{/snippet}

<svelte:head>
	<title>Dailies Tracker</title>
	<meta name="description" content="Choose game servers to organize daily resets and trackers." />
</svelte:head>

<main class="mx-auto max-w-7xl space-y-12 px-6 py-10 sm:py-14">
	<header class="space-y-3">
		<p class="text-sm font-semibold tracking-[0.18em] text-blue-700 uppercase dark:text-blue-300">
			Your daily routine
		</p>
		<h1 class="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl dark:text-slate-100">
			Dailies Tracker
		</h1>
		<p class="max-w-2xl text-lg text-slate-600 dark:text-slate-300">
			Choose a game server to keep its daily reset and trackers close at hand.
		</p>
	</header>

	<section aria-labelledby="collection-title" class="space-y-5">
		<div class="flex flex-wrap items-end justify-between gap-3">
			<div>
				<h2 id="collection-title" class="text-2xl font-semibold text-slate-950 dark:text-slate-100">
					Your collection
				</h2>
				<p class="mt-1 text-sm text-slate-600 dark:text-slate-300">
					{savedServers.length}
					{savedServers.length === 1 ? 'server' : 'servers'} added
				</p>
			</div>
		</div>

		{#if savedServers.length > 0}
			<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{#each savedServers as server (gameServerKey(server))}
					{@const loginKey = gameLoginKey(server)}
					{@const todayLogin = loginEntries[loginKey]?.entries.find(
						(entry) => entry.date === today
					)}
					<article
						class="rounded-2xl border border-blue-200 bg-blue-50/60 p-5 shadow-sm dark:border-blue-900 dark:bg-blue-950/40"
					>
						<div class="flex items-start justify-between gap-3">
							<div class="flex min-w-0 items-center gap-3">
								<div
									aria-hidden="true"
									class="grid size-11 shrink-0 place-items-center rounded-xl bg-blue-700 text-lg font-bold text-white"
								>
									{server.game.slice(0, 1).toUpperCase()}
								</div>
								<div class="min-w-0">
									<h3 class="truncate font-semibold text-slate-950 dark:text-slate-100">
										{server.game}
									</h3>
									<p class="truncate text-sm text-slate-600 dark:text-slate-300">
										{server.server} ({getClientReset(server, now).timeZone})
									</p>
								</div>
							</div>
							<button
								class="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-white hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
								aria-label={`Remove ${server.game} ${server.server} from your collection`}
								onclick={() => updateCollection(server, false)}
							>
								Remove
							</button>
						</div>
						<!-- Collection Timer-->
						<div class="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
							<div class="mt-4">
								{@render serverClock(server)}
							</div>
							<span
								class="rounded-full bg-white px-3 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
							>
								Resets at {getClientReset(server, now).time}
								{getClientReset(server, now).timeZone}
							</span>
						</div>
						{#if data.userId}
							<div class="mt-4 flex flex-wrap items-center gap-3">
								<button
									class="rounded-lg px-3 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60 {todayLogin
										? 'bg-slate-600 hover:bg-slate-700'
										: 'bg-blue-700 hover:bg-blue-800'}"
									disabled={loginPending.includes(loginKey)}
									onclick={() => (todayLogin ? removeLoginToday(server) : logInToday(server))}
								>
									{loginPending.includes(loginKey)
										? 'Updating…'
										: todayLogin
											? "Undo today's login"
											: 'Log today'}
								</button>
								<a
									class="text-sm font-medium text-blue-700 underline-offset-2 hover:underline dark:text-blue-300"
									href={resolve('/tracker/[gameSlug]/[serverSlug]', {
										gameSlug: server.gameSlug,
										serverSlug: server.serverSlug
									})}
								>
									View login heatmap
								</a>
							</div>
							{#if loginMessages[loginKey]}
								<p
									class="mt-2 text-sm text-slate-600 dark:text-slate-300"
									role="status"
									aria-live="polite"
								>
									{loginMessages[loginKey]}
								</p>
							{/if}
						{:else}
							<p class="mt-4 text-sm text-slate-600 dark:text-slate-300">
								Sign in from the navigation bar to track logins for this server.
							</p>
						{/if}
					</article>
				{/each}
			</div>
		{:else}
			<div
				class="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-8 text-center dark:border-slate-700 dark:bg-slate-900"
			>
				<p class="font-medium text-slate-800 dark:text-slate-200">Your collection is empty</p>
				<p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
					Add a server from the grid below to get started.
				</p>
			</div>
		{/if}
	</section>

	<section aria-labelledby="browse-title" class="space-y-5">
		<div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
			<div>
				<h2 id="browse-title" class="text-2xl font-semibold text-slate-950 dark:text-slate-100">
					Browse game servers
				</h2>
				<p class="mt-1 text-sm text-slate-600 dark:text-slate-300">
					{filteredServers.length} available {filteredServers.length === 1 ? 'server' : 'servers'}
				</p>
			</div>
			<label class="w-full sm:max-w-sm">
				<span class="sr-only">Search games and servers</span>
				<input
					bind:value={search}
					type="search"
					placeholder="Search games, servers, or regions"
					class="w-full rounded-xl border-slate-300 bg-white px-4 py-2.5 text-sm shadow-sm placeholder:text-slate-400 focus:border-blue-600 focus:ring-blue-600 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
				/>
			</label>
		</div>

		{#if visibleServers.length > 0}
			<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{#each visibleServers as server (gameServerKey(server))}
					<article
						class="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900"
					>
						<div class="flex items-start gap-3">
							<div
								aria-hidden="true"
								class="grid size-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-lg font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
							>
								{server.game.slice(0, 1).toUpperCase()}
							</div>
							<div class="min-w-0">
								<h3 class="font-semibold text-slate-950 dark:text-slate-100">
									{server.game}
								</h3>
								<p class="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
									{server.server}
								</p>
								{#if server.menuName && server.menuName !== server.game}
									<p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
										{server.menuName}
									</p>
								{/if}
							</div>
						</div>

						<div class="mt-5 flex flex-1 flex-col justify-between gap-4">
							<!-- Browse timer -->
							<div class="space-y-2 text-sm">
								<p class="text-slate-600 dark:text-slate-300">
									{formatRegions(server)}
									<span class="text-slate-500 dark:text-slate-400">
										({server.resetAt === 'utc' ? 'UTC' : server.serverTimezone})
									</span>
								</p>
								<p class="text-slate-700 dark:text-slate-200">
									Daily reset at
									<span class="font-semibold">{getClientReset(server, now).time}</span>
									<span class="text-slate-500 dark:text-slate-400">
										({getClientReset(server, now).timeZone})
									</span>
								</p>
								<div class="pt-1">
									{@render serverClock(server)}
								</div>
							</div>
							<button
								class="w-full rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
								aria-label={`Add ${server.game} ${server.server} to your collection`}
								onclick={() => updateCollection(server, true)}
							>
								Add to collection
							</button>
						</div>
					</article>
				{/each}
			</div>

			{#if visibleServers.length < filteredServers.length}
				<div class="text-center">
					<button
						class="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
						onclick={() => (visibleCount += pageSize)}
					>
						Load more servers
					</button>
				</div>
			{/if}
		{:else}
			<div
				class="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-8 text-center dark:border-slate-700 dark:bg-slate-900"
			>
				<p class="font-medium text-slate-800 dark:text-slate-200">
					{sortedServers.length === 0 ? 'No game servers available' : 'No matching game servers'}
				</p>
				<p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
					{sortedServers.length === 0
						? 'Please check back later.'
						: 'Try a different game, server, or region name.'}
				</p>
			</div>
		{/if}
	</section>
</main>
