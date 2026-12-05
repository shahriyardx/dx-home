// Pure on purpose: importing db here would load Dexie in tests before
// db.test.ts installs its IndexedDB shim.
import type { Bookmark } from "@/shared/storage/db"

/** Rows that were never dragged have no `order`; their id keeps them in add order. */
export const sortKey = (b: Pick<Bookmark, "id" | "order">) => b.order ?? b.id

export const byPosition = (a: Bookmark, b: Bookmark) => sortKey(a) - sortKey(b)

/** One past the last bookmark, so a new one lands at the end. */
export function nextOrder(all: Bookmark[]) {
	return all.reduce((max, b) => Math.max(max, sortKey(b)), 0) + 1
}

/** Moves `id` to where `overId` sits. Pure, so the drag preview and the save agree. */
export function move<T extends { id: number }>(
	list: T[],
	id: number,
	overId: number,
): T[] {
	const from = list.findIndex((b) => b.id === id)
	const to = list.findIndex((b) => b.id === overId)
	if (from < 0 || to < 0 || from === to) return list
	const next = [...list]
	const [item] = next.splice(from, 1)
	next.splice(to, 0, item)
	return next
}
