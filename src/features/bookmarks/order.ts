// Pure on purpose: importing db here would load Dexie in tests before
// db.test.ts installs its IndexedDB shim.
import type { Bookmark, Folder } from "@/shared/storage/db"

/** Rows that were never dragged have no `order`; their id keeps them in add order. */
export const sortKey = (b: Pick<Bookmark, "id" | "order">) => b.order ?? b.id

export const byPosition = (a: Bookmark, b: Bookmark) => sortKey(a) - sortKey(b)

/** One thing on the bookmark row: a bookmark, or a folder of them. */
export type RowItem =
	| { kind: "bookmark"; key: string; order: number; bookmark: Bookmark }
	| {
			kind: "folder"
			key: string
			order: number
			folder: Folder
			items: Bookmark[]
	  }

/**
 * The row as shown: loose bookmarks and folders in one order, each folder
 * holding its bookmarks in their own order. A bookmark whose folder is gone
 * shows on the row rather than vanishing.
 */
export function rowItems(bookmarks: Bookmark[], folders: Folder[]): RowItem[] {
	const ids = new Set(folders.map((f) => f.id))
	const inside = new Map<number, Bookmark[]>()
	const row: RowItem[] = []
	for (const b of bookmarks) {
		if (b.folderId !== undefined && ids.has(b.folderId)) {
			inside.set(b.folderId, [...(inside.get(b.folderId) ?? []), b])
		} else {
			row.push({
				kind: "bookmark",
				key: `b${b.id}`,
				order: sortKey(b),
				bookmark: b,
			})
		}
	}
	for (const f of folders) {
		row.push({
			kind: "folder",
			key: `f${f.id}`,
			order: f.order,
			folder: f,
			items: (inside.get(f.id) ?? []).sort(byPosition),
		})
	}
	return row.sort((a, b) => a.order - b.order)
}

/** Moves the item keyed `from` to where `to` sits. Same list back when nothing moves. */
export function moveKey<T>(
	list: T[],
	keyOf: (item: T) => string,
	from: string,
	to: string,
): T[] {
	const i = list.findIndex((x) => keyOf(x) === from)
	const j = list.findIndex((x) => keyOf(x) === to)
	if (i < 0 || j < 0 || i === j) return list
	const next = [...list]
	const [item] = next.splice(i, 1)
	next.splice(j, 0, item)
	return next
}
