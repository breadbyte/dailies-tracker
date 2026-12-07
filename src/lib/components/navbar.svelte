<!-- src/lib/components/navbar.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { Show, UserButton } from 'svelte-clerk/client';
	import SettingsPage from './settings-page.svelte';
	import { initializePreferences } from '#lib/preferences.svelte.js';

	let {
		signInHref = '/sign-in',
		signUpHref = '/sign-up'
	}: { signInHref?: string; signUpHref?: string } = $props();

	onMount(initializePreferences);
</script>

{#snippet settingsIcon()}
	<svg
		aria-hidden="true"
		viewBox="0 0 20 20"
		fill="none"
		stroke="currentColor"
		stroke-width="1.5"
		class="size-4"
	>
		<path
			stroke-linecap="round"
			stroke-linejoin="round"
			d="M10 6.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"
		/>
		<path
			stroke-linecap="round"
			stroke-linejoin="round"
			d="m16.1 11.7 1.1.9-1.5 2.6-1.4-.5a6.8 6.8 0 0 1-1.4.8l-.3 1.5h-3l-.3-1.5a6.8 6.8 0 0 1-1.4-.8l-1.4.5-1.5-2.6 1.1-.9a6 6 0 0 1 0-1.6l-1.1-.9 1.5-2.6 1.4.5a6.8 6.8 0 0 1 1.4-.8l.3-1.5h3l.3 1.5a6.8 6.8 0 0 1 1.4.8l1.4-.5 1.5 2.6-1.1.9a6 6 0 0 1 0 1.6Z"
		/>
	</svg>
{/snippet}

<nav
	aria-label="Main navigation"
	class="border-b border-gray-200 bg-white dark:border-slate-700 dark:bg-slate-900"
>
	<div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
		<a href="/" class="text-lg font-semibold text-gray-900 dark:text-slate-100">Dailies Tracker</a>

		<div class="flex items-center gap-3">
			<Show when="signed-out">
				<a
					class="rounded-md px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-slate-200 dark:hover:bg-slate-800"
					href={signInHref}
				>
					Log in
				</a>
				<a
					class="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
					href={signUpHref}
				>
					Register
				</a>
			</Show>
			<Show when="signed-in">
				<UserButton>
					<UserButton.UserProfilePage label="Settings" url="settings" labelIcon={settingsIcon}>
						<SettingsPage />
					</UserButton.UserProfilePage>
				</UserButton>
			</Show>
		</div>
	</div>
</nav>
