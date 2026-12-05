import { describe, expect, test } from "bun:test"
import { move, sortKey } from "./order"

const list = [1, 2, 3, 4].map((id) => ({ id }))
const ids = (l: { id: number }[]) => l.map((b) => b.id)

describe("move", () => {
	test("moves forward and backward", () => {
		expect(ids(move(list, 1, 3))).toEqual([2, 3, 1, 4])
		expect(ids(move(list, 4, 2))).toEqual([1, 4, 2, 3])
	})

	test("returns the same list for a no-op", () => {
		expect(move(list, 2, 2)).toBe(list)
		expect(move(list, 9, 2)).toBe(list)
	})
})

test("sortKey falls back to id", () => {
	expect(sortKey({ id: 7 })).toBe(7)
	expect(sortKey({ id: 7, order: 0 })).toBe(0)
})
