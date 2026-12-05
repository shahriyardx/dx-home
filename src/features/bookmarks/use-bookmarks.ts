import type { BookmarkType } from "@/features/bookmarks/schema"
import { type Bookmark, db } from "@/shared/storage/db"
import { useLiveQuery } from "dexie-react-hooks"
import { byPosition, nextOrder } from "./order"

export const useBookmarks = () => {
	const bookmarks =
		useLiveQuery(async () => (await db.bookmarks.toArray()).sort(byPosition)) ||
		([] as Bookmark[])

	const addBookmark = async (values: BookmarkType) => {
		await db.bookmarks.add({
			...values,
			order: nextOrder(await db.bookmarks.toArray()),
		})
	}

	const updateBookmark = async (id: number, values: BookmarkType) => {
		await db.bookmarks.update(id, values)
	}

	const deleteBookmark = async (id: number) => {
		await db.bookmarks.delete(id)
	}

	/** Saves a whole new order, as the drag left it. */
	const reorder = async (ordered: Bookmark[]) => {
		await db.bookmarks.bulkPut(ordered.map((b, i) => ({ ...b, order: i })))
	}

	return {
		bookmarks,
		addBookmark,
		updateBookmark,
		deleteBookmark,
		reorder,
	}
}
