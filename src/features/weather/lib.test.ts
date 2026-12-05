import { describe, expect, test } from "bun:test"
import { describeWeather, pickCurrent, upcoming } from "./lib"

describe("describeWeather", () => {
	test("maps WMO codes to labels", () => {
		const label = (code: number) => describeWeather(code, true).label
		expect(label(0)).toBe("Clear")
		expect(label(2)).toBe("Partly cloudy")
		expect(label(3)).toBe("Cloudy")
		expect(label(48)).toBe("Fog")
		expect(label(53)).toBe("Drizzle")
		expect(label(63)).toBe("Rain")
		expect(label(81)).toBe("Rain")
		expect(label(75)).toBe("Snow")
		expect(label(86)).toBe("Snow")
		expect(label(95)).toBe("Storm")
	})

	test("clear sky picks a night icon after dark", () => {
		expect(describeWeather(0, true).icon).not.toBe(
			describeWeather(0, false).icon,
		)
	})
})

describe("pickCurrent", () => {
	const hours = [{ t: 1000 }, { t: 4600 }, { t: 8200 }]

	test("picks the hour that has started", () => {
		expect(pickCurrent(hours, 5000 * 1000)?.t).toBe(4600)
		expect(pickCurrent(hours, 4600 * 1000)?.t).toBe(4600)
	})

	test("null before the first entry", () => {
		expect(pickCurrent(hours, 999 * 1000)).toBeNull()
	})
})

describe("upcoming", () => {
	const hours = [0, 1, 2, 3, 4].map((h) => ({ t: h * 3600 }))

	test("starts at the current hour", () => {
		const out = upcoming(hours, 1.5 * 3600 * 1000, 3)
		expect(out.map((h) => h.t / 3600)).toEqual([1, 2, 3])
	})

	test("is shorter near the end of the data, empty before it", () => {
		expect(upcoming(hours, 4.2 * 3600 * 1000, 6)).toHaveLength(1)
		expect(upcoming(hours, -1, 6)).toEqual([])
	})
})
