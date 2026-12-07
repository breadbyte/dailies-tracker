<script lang="ts">
	import { preferences, setDarkMode, setTimeFormat } from '#lib/preferences.svelte.js';
</script>

<section aria-labelledby="display-settings-title" class="space-y-5 p-2">
	<h2 id="display-settings-title" class="text-lg font-semibold text-slate-900 dark:text-slate-100">
		Display settings
	</h2>

	<div class="space-y-2">
		<p class="text-sm font-medium text-slate-700 dark:text-slate-300">Time format</p>
		<div class="flex gap-2">
			<button
				type="button"
				class="rounded-md border px-3 py-2 text-sm font-medium {preferences.timeFormat === '12h'
					? 'border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-400 dark:bg-blue-950 dark:text-blue-200'
					: 'border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800'}"
				aria-pressed={preferences.timeFormat === '12h'}
				onclick={() => setTimeFormat('12h')}
			>
				12-hour
			</button>
			<button
				type="button"
				class="rounded-md border px-3 py-2 text-sm font-medium {preferences.timeFormat === '24h'
					? 'border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-400 dark:bg-blue-950 dark:text-blue-200'
					: 'border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800'}"
				aria-pressed={preferences.timeFormat === '24h'}
				onclick={() => setTimeFormat('24h')}
			>
				24-hour
			</button>
		</div>
	</div>

	<div class="flex items-center justify-between gap-4">
		<div>
			<p class="text-sm font-medium text-slate-700 dark:text-slate-300">Dark mode</p>
			<p class="text-xs text-slate-500 dark:text-slate-400">Use a darker appearance for the app.</p>
		</div>
		<button
			type="button"
			class="relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 {preferences.darkMode
				? 'bg-blue-600'
				: 'bg-slate-300'}"
			role="switch"
			aria-checked={preferences.darkMode}
			aria-label="Dark mode"
			onclick={() => setDarkMode(!preferences.darkMode)}
		>
			<span
				class="pointer-events-none inline-block size-5 translate-y-0.5 rounded-full bg-white shadow transition-transform {preferences.darkMode
					? 'translate-x-5'
					: 'translate-x-0.5'}"
			></span>
		</button>
	</div>
</section>
