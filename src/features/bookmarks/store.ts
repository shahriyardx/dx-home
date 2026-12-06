import type { BookmarkType } from "@/features/bookmarks/schema"
import { type Bookmark, db } from "@/shared/storage/db"
import { type RowItem, rowItems } from "./order"

/**
 * Every write to bookmarks and folders. Each runs in one transaction, so the
 * live query sees one change per action (the drag relies on that to know
 * when its preview can go).
 */

const tables = [db.bookmarks, db.folders] as const

const readRow = async () =>
	rowItems(await db.bookmarks.toArray(), await db.folders.toArray())

/** Writes positions 0..n-1 for the row exactly as given. */
async function writeRow(row: RowItem[]) {
	await Promise.all(
		row.map((item, i) =>
			item.kind === "bookmark"
				? db.bookmarks.update(item.bookmark.id, { order: i })
				: db.folders.update(item.folder.id, { order: i }),
		),
	)
}

/** One past the last thing on the row, so a new bookmark lands at the end. */
export async function nextRowOrder() {
	const row = await readRow()
	return row.reduce((max, item) => Math.max(max, item.order), -1) + 1
}

export const addBookmark = (values: BookmarkType) =>
	db.transaction("rw", tables, async () => {
		await db.bookmarks.add({ ...values, order: await nextRowOrder() })
	})

export const updateBookmark = (id: number, values: BookmarkType) =>
	db.bookmarks.update(id, values)

export const saveRow = (row: RowItem[]) =>
	db.transaction("rw", tables, () => writeRow(row))

export const saveFolderOrder = (items: Bookmark[]) =>
	db.transaction("rw", db.bookmarks, () =>
		Promise.all(items.map((b, i) => db.bookmarks.update(b.id, { order: i }))),
	)

/**
 * Drops `draggedId` onto `targetId`: both go into a new folder that takes
 * the target's place. `row` is the order the drag left the row in.
 */
export const createFolder = (
	row: RowItem[],
	draggedId: number,
	targetId: number,
) =>
	db.transaction("rw", tables, async () => {
		const rest = row.filter(
			(r) => !(r.kind === "bookmark" && r.bookmark.id === draggedId),
		)
		await writeRow(rest)
		const at = rest.findIndex(
			(r) => r.kind === "bookmark" && r.bookmark.id === targetId,
		)
		const folderId = await db.folders.add({ name: "Folder", order: at })
		await db.bookmarks.update(targetId, { folderId, order: 0 })
		await db.bookmarks.update(draggedId, { folderId, order: 1 })
		return folderId
	})

/** Drops a bookmark onto a folder: it goes in last. */
export const addToFolder = (
	row: RowItem[],
	bookmarkId: number,
	folderId: number,
) =>
	db.transaction("rw", tables, async () => {
		await writeRow(
			row.filter(
				(r) => !(r.kind === "bookmark" && r.bookmark.id === bookmarkId),
			),
		)
		const inside = (await db.bookmarks.toArray()).filter(
			(b) => b.folderId === folderId,
		)
		const last = inside.reduce((max, b) => Math.max(max, b.order ?? 0), -1)
		await db.bookmarks.update(bookmarkId, { folderId, order: last + 1 })
	})

/**
 * A folder with one bookmark left is just that bookmark: it takes the
 * folder's place. An empty folder is removed. Call inside a transaction.
 */
async function tidy(folderId: number) {
	const folder = await db.folders.get(folderId)
	if (!folder) return
	const inside = (await db.bookmarks.toArray()).filter(
		(b) => b.folderId === folderId,
	)
	if (inside.length > 1) return
	if (inside.length === 1)
		await db.bookmarks.update(inside[0].id, {
			folderId: undefined,
			order: folder.order,
		})
	await db.folders.delete(folderId)
}

/** Takes a bookmark out of its folder, onto the row right after the folder. */
export const moveOut = (bookmarkId: number) =>
	db.transaction("rw", tables, async () => {
		const bookmark = await db.bookmarks.get(bookmarkId)
		if (bookmark?.folderId === undefined) return
		const folderId = bookmark.folderId
		const row = await readRow()
		const at = row.findIndex(
			(r) => r.kind === "folder" && r.folder.id === folderId,
		)
		await writeRow(row)
		// Make room right after the folder.
		await Promise.all(
			row
				.slice(at + 1)
				.map((r, i) =>
					r.kind === "bookmark"
						? db.bookmarks.update(r.bookmark.id, { order: at + 2 + i })
						: db.folders.update(r.folder.id, { order: at + 2 + i }),
				),
		)
		await db.bookmarks.update(bookmarkId, {
			folderId: undefined,
			order: at + 1,
		})
		await tidy(folderId)
	})

/** Puts every bookmark of a folder back on the row, where the folder was. */
export const ungroup = (folderId: number) =>
	db.transaction("rw", tables, async () => {
		const row = await readRow()
		const flat = row.flatMap((r) =>
			r.kind === "folder" && r.folder.id === folderId
				? r.items.map(
						(bookmark): RowItem => ({
							kind: "bookmark",
							key: `b${bookmark.id}`,
							order: 0,
							bookmark,
						}),
					)
				: [r],
		)
		await Promise.all(
			flat.map((r) =>
				r.kind === "bookmark"
					? db.bookmarks.update(r.bookmark.id, { folderId: undefined })
					: null,
			),
		)
		await writeRow(flat)
		await db.folders.delete(folderId)
	})

export const renameFolder = (id: number, name: string) =>
	db.folders.update(id, { name })

export const deleteBookmark = (id: number) =>
	db.transaction("rw", tables, async () => {
		const bookmark = await db.bookmarks.get(id)
		await db.bookmarks.delete(id)
		if (bookmark?.folderId !== undefined) await tidy(bookmark.folderId)
	})
