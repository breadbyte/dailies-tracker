<script lang="ts">
	import './layout.css';
	import DemoLinks from './demo/DemoLinks.svelte';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';
	import { ClerkProvider } from 'svelte-clerk';
	import Navbar from '#lib/components/navbar.svelte';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<ClerkProvider>
	<Navbar />
	{@render children()}
	<DemoLinks />
</ClerkProvider>
