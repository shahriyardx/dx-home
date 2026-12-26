import { defineStorageItem } from "@/shared/storage"

export type SidePanelTab = "backgrounds" | "saved" | "settings"

/** The side panel's open tab. Stored, so a page can open the panel on a given tab. */
export const sidePanelTab = defineStorageItem<SidePanelTab, unknown>(
	"local",
	"dx-sidepanel-tab",
	"backgrounds",
	{
		deserialize: (value) =>
			value === "saved" || value === "settings" ? value : "backgrounds",
	},
)

type FirefoxBrowser = { sidebarAction?: { open: () => Promise<void> } }

// sidePanel.open needs a window id, and only works while a click still counts
// as the user's action — no await before it. So the id is read up front.
let windowId: number | undefined
void chrome.windows?.getCurrent().then((w) => {
	windowId = w.id
})

/** Opens the side panel on `tab`. Call it straight from a click. */
export function openSidePanel(tab: SidePanelTab) {
	void sidePanelTab.set(tab)
	if (chrome.sidePanel) {
		if (windowId !== undefined) void chrome.sidePanel.open({ windowId })
	} else {
		void (
			globalThis as { browser?: FirefoxBrowser }
		).browser?.sidebarAction?.open()
	}
}
