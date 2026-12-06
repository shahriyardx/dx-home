import { describe, expect, test } from "bun:test"
import type { ReadingItem } from "@/shared/storage/db"
import { ago, groupByDay } from "./group"

const item = (id: number, savedAt: Date): ReadingItem => ({
	id,
	title: `t${id}`,
	url: `https://e.com/${id}`,
	icon: "",
	read: false,
	savedAt,
})

describe("groupByDay", () => {
	const now = new Date(2026, 11, 6, 10, 0)

	test("splits by local calendar day, not 24-hour windows", () => {
		const groups = groupByDay(
			[
				item(1, new Date(2026, 11, 6, 0, 5)), // today, just after midnight
				item(2, new Date(2026, 11, 5, 23, 50)), // yesterday, 10 minutes before
				item(3, new Date(2026, 10, 30, 9, 0)), // 6 days back: still this week
				item(4, new Date(2026, 10, 29, 23, 0)), // 7 days back: earlier
			],
			now,
		)
		expect(groups.map((g) => [g.label, g.items.map((i) => i.id)])).toEqual([
			["Today", [1]],
			["This week", [2, 3]],
			["Earlier", [4]],
		])
	})

	test("leaves out empty groups", () => {
		const groups = groupByDay([item(1, new Date(2026, 9, 1))], now)
		expect(groups.map((g) => g.label)).toEqual(["Earlier"])
	})
})

test("ago", () => {
	const now = new Date(2026, 11, 6, 10, 0).getTime()
	const back = (mins: number) => new Date(now - mins * 60_000)
	expect(ago(back(0), now)).toBe("now")
	expect(ago(back(5), now)).toBe("5m")
	expect(ago(back(150), now)).toBe("2h")
	expect(ago(back(3 * 24 * 60), now)).toBe("3d")
	expect(ago(back(15 * 24 * 60), now)).toBe("2w")
})
