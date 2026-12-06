import { describe, expect, test } from "bun:test"
import type { Bookmark } from "@/shared/storage/db"
import { moveKey, rowItems, sortKey } from "./order"

const list = ["a", "b", "c", "d"]
const self = (x: string) => x

describe("moveKey", () => {
	test("moves forward and backward", () => {
		expect(moveKey(list, self, "a", "c")).toEqual(["b", "c", "a", "d"])
		expect(moveKey(list, self, "d", "b")).toEqual(["a", "d", "b", "c"])
	})

	test("returns the same list for a no-op", () => {
		expect(moveKey(list, self, "b", "b")).toBe(list)
		expect(moveKey(list, self, "z", "b")).toBe(list)
	})
})

test("sortKey falls back to id", () => {
	expect(sortKey({ id: 7 })).toBe(7)
	expect(sortKey({ id: 7, order: 0 })).toBe(0)
})

describe("rowItems", () => {
	const bm = (id: number, order: number, folderId?: number): Bookmark => ({
		id,
		label: `b${id}`,
		url: "https://x.tld",
		order,
		folderId,
	})

	test("mixes folders into the row and fills them in their own order", () => {
		const row = rowItems(
			[bm(1, 0), bm(2, 1, 9), bm(3, 0, 9), bm(4, 3)],
			[{ id: 9, name: "Work", order: 2 }],
		)
		expect(row.map((r) => r.key)).toEqual(["b1", "f9", "b4"])
		const folder = row[1]
		expect(folder.kind === "folder" && folder.items.map((b) => b.id)).toEqual([
			3, 2,
		])
	})

	test("a bookmark whose folder is gone stays on the row", () => {
		expect(rowItems([bm(1, 0, 42)], []).map((r) => r.key)).toEqual(["b1"])
	})
})
