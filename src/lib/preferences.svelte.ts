export type TimeFormat = '12h' | '24h';

const storageKey = 'dailies-tracker:preferences';

export const preferences = $state({
	timeFormat: '24h' as TimeFormat,
	darkMode: false
});

let initialized = false;

export function initializePreferences() {
	if (initialized || typeof window === 'undefined') return;
	initialized = true;

	try {
		const stored = localStorage.getItem(storageKey);
		if (stored) {
			const parsed: unknown = JSON.parse(stored);
			if (
				typeof parsed === 'object' &&
				parsed !== null &&
				'timeFormat' in parsed &&
				(parsed.timeFormat === '12h' || parsed.timeFormat === '24h') &&
				'darkMode' in parsed &&
				typeof parsed.darkMode === 'boolean'
			) {
				preferences.timeFormat = parsed.timeFormat;
				preferences.darkMode = parsed.darkMode;
			} else {
				console.error('Saved display preferences have an invalid format.');
			}
		}
	} catch (cause) {
		console.error('Could not read saved display preferences.', cause);
	}

	applyTheme();
}

export function setTimeFormat(timeFormat: TimeFormat) {
	preferences.timeFormat = timeFormat;
	savePreferences();
}

export function setDarkMode(darkMode: boolean) {
	preferences.darkMode = darkMode;
	applyTheme();
	savePreferences();
}

function applyTheme() {
	if (typeof document !== 'undefined') {
		document.documentElement.classList.toggle('dark', preferences.darkMode);
	}
}

function savePreferences() {
	try {
		localStorage.setItem(storageKey, JSON.stringify(preferences));
	} catch (cause) {
		console.error('Could not save display preferences.', cause);
	}
}
