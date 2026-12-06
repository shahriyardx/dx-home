import { expect, test } from "bun:test"
import { dailyPhotoUrl } from "./collection"

test("dailyPhotoUrl: one photo per local calendar day", () => {
	const morning = new Date(2026, 11, 6, 0, 1)
	const night = new Date(2026, 11, 6, 23, 59)
	expect(dailyPhotoUrl(morning)).toBe(dailyPhotoUrl(night))
	expect(dailyPhotoUrl(morning)).toContain("dx-2026-12-06/2560/1440")
	expect(dailyPhotoUrl(new Date(2026, 11, 7, 0, 0))).toContain("dx-2026-12-07")
	expect(dailyPhotoUrl(morning, 800, 450)).toContain("dx-2026-12-06/800/450")
})
