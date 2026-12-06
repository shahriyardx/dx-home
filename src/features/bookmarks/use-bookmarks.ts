import { db } from "@/shared/storage/db"
import { useLiveQuery } from "dexie-react-hooks"
import { type RowItem, rowItems } from "./order"
import * as store from "./store"

const EMPTY: RowItem[] = []

/** The bookmark row, kept live from the database, and every action on it. */
export const useBookmarks = () => {
	const items =
		useLiveQuery(async () =>
			rowItems(await db.bookmarks.toArray(), await db.folders.toArray()),
		) ?? EMPTY

	return { items, ...store }
}
