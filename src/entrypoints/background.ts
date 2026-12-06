import { db } from "@/shared/storage/db"
import { defineStorageItem } from "@/shared/storage"
import { tasksItem, type Task } from "@/features/tasks/tasks-context"
import { pruneDone } from "@/features/tasks/lib/prune"
import { addBookmark } from "@/features/bookmarks/store"
import { customBackground } from "@/features/backgrounds/use-background"
import { defineBackground } from "wxt/utils/define-background"
import { createId } from "@paralleldrive/cuid2"
import { isSafeImageUrl, isSafeWebUrl } from "@/shared/lib/utils"

export type Tab = {
	title: string
	url: string
	icon: string
}

type CachedTab = { title: string; url: string; icon: string }

/** Firefox's sidebar, which @types/chrome does not describe. */
type FirefoxBrowser = { sidebarAction?: { open: () => Promise<void> } }

// The service worker is torn down after ~30s idle, so tab state has to live in
// storage.session rather than a module-scoped object — otherwise onRemoved wakes
// a fresh worker with an empty cache and records nothing.
const tabCache = defineStorageItem<Record<number, CachedTab>>(
	"session",
	"dx-open-tabs",
	{},
)

export default defineBackground(() => {
	// Tab events fire in bursts; serialize the read-modify-writes so they don't
	// clobber each other.
	let queue: Promise<unknown> = Promise.resolve()
	const enqueue = <T>(job: () => Promise<T>): Promise<T> => {
		const run = queue.then(job, job)
		queue = run.catch(() => {})
		return run
	}

	const rememberTab = (tab: chrome.tabs.Tab) =>
		enqueue(async () => {
			if (tab.id == null) return
			const cache = await tabCache.get()
			cache[tab.id] = {
				title: tab.title || "",
				url: tab.url || "",
				icon: tab.favIconUrl || "",
			}
			await tabCache.set(cache)
		})

	// Open sidepanel on action icon click. Chrome only: Firefox has no
	// sidePanel (its sidebar opens from the toolbar on its own), and an
	// unguarded call would throw here and skip every menu set up below.
	chrome.sidePanel?.setPanelBehavior({ openPanelOnActionClick: true })

	// This runs on every worker start, not only on install, and menu items
	// outlive the worker: creating them again would fail with "duplicate id"
	// and keep the old definitions. Clear first, then create.
	chrome.contextMenus.removeAll(() => {
		// Right-click anywhere on our own page: not everyone knows the toolbar
		// icon opens the side panel. Limited to this extension's pages, where the
		// web-page items below mean nothing.
		// The web-page items are limited to web pages in turn. With two or more
		// items showing, Chrome folds them all into a "DxHome" submenu, and this
		// one would be hidden inside it.
		const webPages = ["http://*/*", "https://*/*", "file:///*"]
		chrome.contextMenus.create({
			id: "open-side-panel",
			title: "Open side panel",
			contexts: ["all"],
			documentUrlPatterns: [chrome.runtime.getURL("/*")],
		})

		// Context menu for saving to reading list
		chrome.contextMenus.create({
			id: "save-reading-list",
			title: "Save to Reading List",
			contexts: ["page", "link"],
			documentUrlPatterns: webPages,
		})

		// Context menu for setting image as background
		chrome.contextMenus.create({
			id: "set-background",
			title: "Set Image as Background",
			contexts: ["image"],
			documentUrlPatterns: webPages,
		})

		// Context menu for adding to tasks
		chrome.contextMenus.create({
			id: "add-task",
			title: "Add to Tasks",
			contexts: ["page", "selection", "link"],
			documentUrlPatterns: webPages,
		})

		// Context menu for bookmarking page
		chrome.contextMenus.create({
			id: "bookmark-page",
			title: "Bookmark This Page",
			contexts: ["page"],
			documentUrlPatterns: webPages,
		})
	})

	chrome.contextMenus.onClicked.addListener(async (info, tab) => {
		if (info.menuItemId === "open-side-panel") {
			// No await before this: sidePanel.open only works while the click
			// still counts as the user's action.
			if (chrome.sidePanel && tab?.windowId !== undefined)
				void chrome.sidePanel.open({ windowId: tab.windowId })
			else
				void (
					globalThis as { browser?: FirefoxBrowser }
				).browser?.sidebarAction?.open()
			return
		}
		if (info.menuItemId === "save-reading-list") {
			const url = info.linkUrl || info.pageUrl
			// linkUrl is the raw href of whatever was right-clicked, so a page can
			// offer a javascript: link here. It is later handed to window.open from
			// an extension page, where it would run with our origin.
			if (!url || !isSafeWebUrl(url)) return
			const [tab] = await chrome.tabs.query({
				active: true,
				currentWindow: true,
			})
			await db.readinglist.add({
				title: info.selectionText || tab?.title || url,
				url,
				icon: tab?.favIconUrl || "",
				read: false,
				savedAt: new Date(),
			})
		}

		if (info.menuItemId === "set-background" && info.srcUrl) {
			// Re-fetched on every new tab, so a page-controlled URL here is a
			// persistent beacon that outlives the page itself.
			if (!isSafeImageUrl(info.srcUrl)) return
			await customBackground.set(info.srcUrl)
		}
		if (info.menuItemId === "add-task") {
			const [tab] = await chrome.tabs.query({
				active: true,
				currentWindow: true,
			})
			// linkText is populated by Chrome but missing from @types/chrome.
			const linkText = (info as { linkText?: string }).linkText
			const title = info.linkUrl
				? linkText || info.linkUrl
				: info.selectionText || tab?.title || "Untitled task"
			const task: Task = {
				id: createId(),
				title,
				description: info.linkUrl || undefined,
				done: false,
				createdAt: new Date(),
			}
			// storage.sync caps a single item at QUOTA_BYTES_PER_ITEM (8KB). Without
			// this the set() rejects inside the listener and the task vanishes with
			// no error surfaced anywhere.
			try {
				const existing = pruneDone(await tasksItem.get(), new Date())
				await tasksItem.set([...existing, task])
			} catch (err) {
				console.error(
					"[dx-home] could not save task — storage.sync item quota reached",
					err,
				)
			}
		}

		if (info.menuItemId === "bookmark-page") {
			const [tab] = await chrome.tabs.query({
				active: true,
				currentWindow: true,
			})
			if (tab?.title && tab.url) {
				await addBookmark({ label: tab.title, url: tab.url })
			}
		}
	})

	chrome.tabs.onCreated.addListener((tab) => {
		rememberTab(tab)
	})

	chrome.tabs.onUpdated.addListener((_tabId, _changeInfo, tab) => {
		rememberTab(tab)
	})

	chrome.tabs.onRemoved.addListener(async (tabId) => {
		const tab = await enqueue(async () => {
			const cache = await tabCache.get()
			const entry = cache[tabId]
			if (entry) {
				delete cache[tabId]
				await tabCache.set(cache)
			}
			return entry
		})

		if (tab && isSafeWebUrl(tab.url)) {
			await db.recenttabs.add(tab)
		}
	})
})
