// Virtual modules keep vendor/build integration out of application imports.
declare module 'virtual:game-data' {
	const gameData: unknown;
	export default gameData;
}