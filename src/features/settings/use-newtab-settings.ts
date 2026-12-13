import { useCallback } from "react"
import { defineStorageItem, useStorageItem } from "@/shared/storage"

export interface NewtabSettings {
	showClock: boolean
	clock24h: boolean
	showSearch: boolean
	showBookmarks: boolean
	showRecentTabs: boolean
	showRightPanel: boolean
	showReadingList: boolean
	showDevServers: boolean
	fahrenheit: boolean
}

const DEFAULTS: NewtabSettings = {
	showClock: true,
	clock24h: false,
	showSearch: true,
	showBookmarks: true,
	showRecentTabs: true,
	showRightPanel: true,
	showReadingList: false,
	// Off by default: most people never run a dev server. Turning it on in
	// settings is also what asks for localhost access.
	showDevServers: false,
	fahrenheit: false,
}

export const newtabSettings = defineStorageItem<
	NewtabSettings,
	Partial<NewtabSettings>
>("local", "dx-newtab-settings", DEFAULTS, {
	// Merged over DEFAULTS so a setting introduced in a later version still has
	// a value for users whose stored object predates it.
	deserialize: (saved) => ({ ...DEFAULTS, ...saved }),
})

export function useNewtabSettings() {
	const { value: settings, setValue, loaded } = useStorageItem(newtabSettings)

	const updateSetting = useCallback(
		<K extends keyof NewtabSettings>(key: K, value: NewtabSettings[K]) => {
			setValue({ ...settings, [key]: value })
		},
		[settings, setValue],
	)

	return { settings, updateSetting, loaded }
}
