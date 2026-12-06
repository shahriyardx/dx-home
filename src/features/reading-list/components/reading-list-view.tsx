import { BookOpen, Check, Plus, Trash2 } from "lucide-react"
import { useEffect, useState } from "react"
import { useReadingList } from "@/features/reading-list/use-reading-list"
import { Favicon } from "@/shared/components/favicon"
import { cn, isSafeWebUrl, openExternal } from "@/shared/lib/utils"
import type { ReadingItem } from "@/shared/storage/db"
import { Button } from "@/shared/ui/button"
import { ago, groupByDay } from "../lib/group"

/**
 * The side panel's Saved tab: a title with Save page, then saved pages
 * grouped by day. The circle marks a page read, the way a task is ticked.
 */
export function ReadingListView() {
	const { items, addItem, toggleRead, deleteItem } = useReadingList()
	const unread = items.filter((i) => !i.read).length

	return (
		<div className="flex flex-col">
			<div className="flex items-center gap-2.5 px-1 pt-0.5 pb-2.5">
				<div className="min-w-0 flex-1">
					<h2 className="text-xl font-extrabold tracking-tight">
						Reading list
					</h2>
					<p className="text-xs text-muted">
						{items.length === 0
							? "Pages you keep for later"
							: unread
								? `${unread} to read`
								: "All read"}
					</p>
				</div>
				<SaveButton items={items} onSave={addItem} />
			</div>

			{items.length === 0 ? (
				<div className="mt-2 flex flex-col items-center gap-2.5 rounded-[1.5rem] bg-field px-6 py-11 text-center">
					<BookOpen className="size-7 text-muted" />
					<p className="text-sm font-bold">Nothing saved yet</p>
					{/* Matches the context menu title in background.ts. */}
					<p className="text-[13px] text-muted">
						Tip: right-click any page → Save to Reading List
					</p>
				</div>
			) : (
				groupByDay(items).map((group) => (
					<section key={group.label}>
						<h3 className="mx-2 mt-4 mb-1.5 text-xs font-bold tracking-wider text-muted uppercase">
							{group.label}
						</h3>
						<div className="flex flex-col gap-0.5 rounded-[1.375rem] bg-field p-1">
							{group.items.map((item) => (
								<Row
									key={item.id}
									item={item}
									onToggleRead={toggleRead}
									onDelete={deleteItem}
								/>
							))}
						</div>
					</section>
				))
			)}
		</div>
	)
}

/** The page in this window's active tab, kept current as tabs change. */
function useCurrentTab() {
	const [tab, setTab] = useState<chrome.tabs.Tab>()
	useEffect(() => {
		const read = () =>
			chrome.tabs
				.query({ active: true, currentWindow: true })
				.then(([t]) => setTab(t))
		const onUpdated = (
			_id: number,
			info: chrome.tabs.OnUpdatedInfo,
			t: chrome.tabs.Tab,
		) => {
			if (t.active && (info.url || info.title || info.favIconUrl)) void read()
		}
		void read()
		chrome.tabs.onActivated.addListener(read)
		chrome.tabs.onUpdated.addListener(onUpdated)
		return () => {
			chrome.tabs.onActivated.removeListener(read)
			chrome.tabs.onUpdated.removeListener(onUpdated)
		}
	}, [])
	return tab
}

/** Saves the active tab. Says Saved when it is already in the list, so it is never saved twice. */
function SaveButton({
	items,
	onSave,
}: {
	items: ReadingItem[]
	onSave: (title: string, url: string, icon: string) => Promise<void>
}) {
	const tab = useCurrentTab()
	const [saving, setSaving] = useState(false)
	const url = tab?.url ?? ""
	// Browser pages (chrome://, the new tab) cannot be opened from a link later.
	const savable = isSafeWebUrl(url)

	if (items.some((i) => i.url === url))
		return (
			<span className="flex h-10 shrink-0 items-center gap-1.5 rounded-[1.25rem] bg-tonal px-4 text-[13px] font-bold text-on-tonal">
				<Check className="size-4" />
				Saved
			</span>
		)

	const save = async () => {
		if (!tab?.url) return
		setSaving(true)
		try {
			await onSave(tab.title || tab.url, tab.url, tab.favIconUrl || "")
		} finally {
			setSaving(false)
		}
	}

	return (
		<Button
			variant="primary"
			onClick={save}
			disabled={!savable || saving}
			title={savable ? undefined : "This page can't be saved"}
			className="shrink-0 text-[13px] font-bold"
		>
			<Plus />
			Save page
		</Button>
	)
}

function Row({
	item,
	onToggleRead,
	onDelete,
}: {
	item: ReadingItem
	onToggleRead: (id: number) => void
	onDelete: (id: number) => void
}) {
	return (
		<div className="group flex items-center gap-3 rounded-[1.125rem] py-2 ps-2.5 pe-1.5 transition-colors hover:bg-field-hover">
			<button
				type="button"
				onClick={() => onToggleRead(item.id)}
				title={item.read ? "Mark unread" : "Mark read"}
				className={cn(
					"pressable grid size-[1.375rem] shrink-0 place-items-center rounded-[0.6875rem]",
					item.read
						? "bg-primary text-on-primary"
						: "border-2 border-muted/70 hover:border-fg",
				)}
			>
				{item.read && <Check className="size-3.5" strokeWidth={3} />}
			</button>
			<button
				type="button"
				onClick={() => openExternal(item.url)}
				title={item.title}
				className="min-w-0 flex-1 text-left"
			>
				<span
					className={cn(
						"block truncate text-[13.5px] font-semibold",
						item.read && "text-muted line-through",
					)}
				>
					{item.title}
				</span>
				<span className="flex items-center gap-1.5 text-xs text-muted">
					{item.icon ? (
						<img
							src={item.icon}
							alt=""
							className="size-3 shrink-0 rounded-sm"
						/>
					) : (
						<Favicon
							url={item.url}
							size={12}
							className="size-3 shrink-0 rounded-sm"
						/>
					)}
					<span className="truncate">{host(item.url)}</span>
				</span>
			</button>
			{/* The age gives way to delete on hover, so the row never gets wider. */}
			<span className="w-8 shrink-0 text-center text-[11px] text-muted group-focus-within:hidden group-hover:hidden">
				{ago(item.savedAt)}
			</span>
			<Button
				variant="ghost"
				size="icon-sm"
				onClick={() => onDelete(item.id)}
				title="Delete"
				className="hidden shrink-0 group-focus-within:grid group-hover:grid hover:text-danger"
			>
				<Trash2 />
			</Button>
		</div>
	)
}

const host = (url: string) => {
	try {
		return new URL(url).hostname.replace(/^www\./, "")
	} catch {
		return url
	}
}
