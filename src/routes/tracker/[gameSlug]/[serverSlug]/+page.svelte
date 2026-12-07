<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { SvelteDate, SvelteMap } from 'svelte/reactivity';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let clientToday = $state<string | null>(null);
	let entryOverride = $state<PageProps['data']['entries'] | null>(null);
	const entries = $derived(entryOverride ?? data.entries);
	let removingDates = $state<string[]>([]);
	let actionMessage = $state('');
	const today = $derived(clientToday ?? data.today);
	let previousEntries: typeof data.entries | undefined;

	$effect(() => {
		const currentEntries = data.entries;
		if (currentEntries !== previousEntries) {
			previousEntries = currentEntries;
			entryOverride = null;
		}
	});

	const startDate = $derived.by(() => {
		const start = new SvelteDate(`${today}T00:00:00.000Z`);
		start.setUTCDate(start.getUTCDate() - 364 - start.getUTCDay());
		return start.toISOString().slice(0, 10);
	});

	onMount(() => {
		const now = new SvelteDate();
		clientToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
			now.getDate()
		).padStart(2, '0')}`;
	});

	const countsByDate = $derived.by(() => {
		const counts = new SvelteMap<string, number>();
		for (const entry of entries) {
			if (entry.date >= startDate && entry.date <= today) {
				counts.set(entry.date, (counts.get(entry.date) ?? 0) + 1);
			}
		}
		return counts;
	});
	const visibleLoginCount = $derived(
		[...countsByDate.values()].reduce((total, count) => total + count, 0)
	);

	const weeks = $derived.by(() => {
		const end = new SvelteDate(`${today}T00:00:00.000Z`);
		const start = new SvelteDate(`${startDate}T00:00:00.000Z`);

		const result: { month: string | null; days: { date: string; count: number }[] }[] = [];
		for (let week = 0; week < 53; week++) {
			const days: { date: string; count: number }[] = [];
			let month: string | null = null;
			for (let day = 0; day < 7; day++) {
				const date = new SvelteDate(start.getTime());
				date.setUTCDate(start.getUTCDate() + week * 7 + day);
				const dateString = date.toISOString().slice(0, 10);
				if (date.getUTCDate() === 1 || (week === 0 && day === 0)) {
					month = new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' }).format(date);
				}
				days.push({ date: dateString, count: countsByDate.get(dateString) ?? 0 });
			}
			result.push({ month, days });
		}
		return { end: end.toISOString().slice(0, 10), weeks: result };
	});

	function cellClass(date: string, count: number) {
		if (date > weeks.end) return 'bg-slate-100 dark:bg-slate-800';
		if (count >= 4) return 'bg-emerald-800 dark:bg-emerald-300';
		if (count === 3) return 'bg-emerald-700 dark:bg-emerald-400';
		if (count === 2) return 'bg-emerald-500 dark:bg-emerald-500';
		if (count === 1) return 'bg-emerald-300 dark:bg-emerald-700';
		return 'bg-slate-200 dark:bg-slate-700';
	}

	async function removeLoginForDate(date: string) {
		const entry = entries.find((record) => record.date === date);
		if (!entry || !data.userId || !data.sidecarid || removingDates.includes(date)) return;

		removingDates = [...removingDates, date];
		actionMessage = '';
		try {
			const response = await fetch(
				`/api/user/${encodeURIComponent(data.userId)}/sidecar/${encodeURIComponent(
					data.sidecarid
				)}/logintracker/${encodeURIComponent(entry.id)}`,
				{ method: 'DELETE' }
			);
			if (!response.ok) {
				throw new Error(`Removing the login for ${date} failed with status ${response.status}.`);
			}
			entryOverride = entries.filter((record) => record.id !== entry.id);
			actionMessage = `Login for ${date} removed.`;
		} catch (cause) {
			actionMessage =
				cause instanceof Error ? cause.message : `Could not remove the login for ${date}.`;
		} finally {
			removingDates = removingDates.filter((pendingDate) => pendingDate !== date);
		}
	}
</script>

<svelte:head>
	<title>{data.game} login heatmap | Dailies Tracker</title>
	<meta name="description" content={`Login history for ${data.game} on ${data.server}.`} />
</svelte:head>

<main class="mx-auto max-w-7xl space-y-8 px-6 py-10 sm:py-14">
	<a
		class="text-sm font-medium text-blue-700 underline-offset-2 hover:underline dark:text-blue-300"
		href={resolve('/')}
	>
		← Back to your collection
	</a>

	<header class="space-y-2">
		<p class="text-sm font-semibold tracking-[0.18em] text-blue-700 uppercase dark:text-blue-300">
			Login history
		</p>
		<h1 class="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-slate-100">
			{data.game}
		</h1>
		<p class="text-slate-600 dark:text-slate-300">{data.server}</p>
		<p class="text-sm text-slate-600 dark:text-slate-400">
			{visibleLoginCount}
			{visibleLoginCount === 1 ? 'login recorded' : 'logins recorded'} in the last year
		</p>
	</header>

	<section
		aria-labelledby="heatmap-title"
		class="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900"
	>
		<h2 id="heatmap-title" class="font-semibold text-slate-950 dark:text-slate-100">
			Daily login activity
		</h2>
		<p class="text-sm text-slate-600 dark:text-slate-300">
			Select an active day to remove one login.
		</p>
		<div class="overflow-x-auto pb-2">
			<div class="inline-flex min-w-max gap-1">
				<div aria-hidden="true" class="grid grid-rows-7 gap-1 pt-6 pr-1 text-xs text-slate-500">
					<span>Sun</span>
					<span>Mon</span>
					<span>Tue</span>
					<span>Wed</span>
					<span>Thu</span>
					<span>Fri</span>
					<span>Sat</span>
				</div>
				<div class="inline-flex gap-1">
					{#each weeks.weeks as week, index (index)}
						<div class="space-y-1">
							<span class="block h-4 text-xs leading-4 text-slate-500">{week.month ?? ''}</span>
							<div class="grid grid-rows-7 gap-1">
								{#each week.days as day (day.date)}
									{#if day.count > 0 && day.date <= today && data.sidecarid}
										<button
											type="button"
											class="size-3 rounded-sm {cellClass(
												day.date,
												day.count
											)} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-wait disabled:opacity-60"
											title={`Remove one login for ${day.date}`}
											aria-label={`Remove one login for ${day.date}`}
											disabled={removingDates.includes(day.date)}
											onclick={() => removeLoginForDate(day.date)}
										></button>
									{:else}
										<span
											role="img"
											class="size-3 rounded-sm {cellClass(day.date, day.count)}"
											title={`${day.date}: ${day.count} ${day.count === 1 ? 'login' : 'logins'}`}
											aria-label={`${day.date}: ${day.count} ${day.count === 1 ? 'login' : 'logins'}`}
										></span>
									{/if}
								{/each}
							</div>
						</div>
					{/each}
				</div>
			</div>
		</div>
		<div class="flex items-center justify-end gap-2 text-xs text-slate-600 dark:text-slate-300">
			<span>Less</span>
			<span aria-hidden="true" class="size-3 rounded-sm bg-slate-200 dark:bg-slate-700"></span>
			<span aria-hidden="true" class="size-3 rounded-sm bg-emerald-300 dark:bg-emerald-700"></span>
			<span aria-hidden="true" class="size-3 rounded-sm bg-emerald-500"></span>
			<span aria-hidden="true" class="size-3 rounded-sm bg-emerald-700 dark:bg-emerald-400"></span>
			<span>More</span>
		</div>
		{#if actionMessage}
			<p class="text-sm text-slate-600 dark:text-slate-300" role="status" aria-live="polite">
				{actionMessage}
			</p>
		{/if}
	</section>

	<a
		class="inline-flex rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
		href={resolve('/')}
	>
		Back to games
	</a>
</main>
