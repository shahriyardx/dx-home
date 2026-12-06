import { describe, expect, test } from "bun:test"
import { isRepeat, nextDue } from "./repeat"

// Sunday, Dec 6 2026, 10:24 AM local.
const now = new Date(2026, 11, 6, 10, 24)
const at = (mo: number, d: number, h = 16, m = 30) =>
	new Date(2026, mo, d, h, m)

describe("nextDue", () => {
	test("daily and weekly keep the time of day", () => {
		expect(nextDue(at(11, 6), "daily", now)).toEqual(at(11, 7))
		expect(nextDue(at(11, 6), "weekly", now)).toEqual(at(11, 13))
	})

	test("weekdays skip the weekend", () => {
		// Friday Dec 11 -> Monday Dec 14.
		expect(nextDue(at(11, 11), "weekdays", at(11, 11, 17))).toEqual(at(11, 14))
	})

	test("monthly clamps to a shorter month", () => {
		const jan31 = new Date(2027, 0, 31, 9)
		expect(nextDue(jan31, "monthly", jan31)).toEqual(new Date(2027, 1, 28, 9))
	})

	test("an overdue task skips the times it missed", () => {
		// Due daily since Dec 1 at 4:30 PM; ticked Dec 6 at 10:24 AM -> today 4:30 PM.
		expect(nextDue(at(11, 1), "daily", now)).toEqual(at(11, 6))
	})
})

test("isRepeat rejects anything else", () => {
	expect(isRepeat("weekly")).toBe(true)
	expect(isRepeat("hourly")).toBe(false)
	expect(isRepeat(undefined)).toBe(false)
})
