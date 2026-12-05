import { describe, expect, test } from "bun:test"
import type { Task } from "@/features/tasks/tasks-context"
import { pruneDone } from "./prune"

const now = new Date(2026, 11, 6, 12)
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000)

const task = (id: string, done: boolean, doneAt?: Date): Task => ({
	id,
	title: id,
	done,
	doneAt,
	createdAt: daysAgo(30),
})

describe("pruneDone", () => {
	test("drops tasks done more than 7 days ago, keeps the rest", () => {
		const out = pruneDone(
			[
				task("open", false),
				task("recent", true, daysAgo(6)),
				task("old", true, daysAgo(8)),
			],
			now,
		)
		expect(out.map((t) => t.id)).toEqual(["open", "recent"])
	})

	test("stamps legacy done tasks instead of deleting them", () => {
		const out = pruneDone([task("legacy", true)], now)
		expect(out).toHaveLength(1)
		expect(out[0].doneAt).toEqual(now)
	})

	test("returns the same array when nothing changes", () => {
		const tasks = [task("open", false), task("recent", true, daysAgo(1))]
		expect(pruneDone(tasks, now)).toBe(tasks)
	})
})
