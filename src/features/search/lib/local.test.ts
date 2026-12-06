import { describe, expect, test } from "bun:test"
import { matchLocal } from "./local"

const data = {
	bookmarks: [
		{ id: 1, label: "Figma", url: "https://figma.com" },
		{
			id: 2,
			label: "Design files",
			url: "https://www.figma.com/files",
			folder: "Work",
		},
		{ id: 3, label: "Gmail", url: "https://mail.google.com" },
	],
	tasks: [
		{ id: "a", title: "Review Figma file", when: "Wed" },
		{ id: "b", title: "Buy milk" },
	],
	reading: [
		{
			id: 9,
			title: "Figma variables, a practical guide",
			url: "https://web.dev/x",
		},
	],
}

describe("matchLocal", () => {
	test("finds matches in every group, best first", () => {
		const r = matchLocal("fig", data)
		expect(r.map((x) => x.key)).toEqual(["b1", "b2", "ta", "r9"])
	})

	test("a site address match ranks after a title match, and folders show", () => {
		const [first, second] = matchLocal("fig", data)
		expect(first.title).toBe("Figma")
		expect(second.meta).toBe("in Work")
	})

	test("needs two letters", () => {
		expect(matchLocal("f", data)).toEqual([])
	})

	test("caps each group", () => {
		const many = {
			...data,
			bookmarks: Array.from({ length: 9 }, (_, i) => ({
				id: i,
				label: `Fig ${i}`,
				url: "https://x.tld",
			})),
		}
		expect(
			matchLocal("fig", many, 3).filter((r) => r.group === "Bookmarks"),
		).toHaveLength(3)
	})
})
