/**
 * Repeating tasks. A repeating task is never marked done: ticking it moves
 * its deadline to the next time it is due, so one task carries on and no
 * copies pile up. Local getters throughout (see deadline.ts).
 */

export const REPEATS = [
	{ value: "daily", label: "Every day", short: "Daily" },
	{ value: "weekdays", label: "Weekdays", short: "Weekdays" },
	{ value: "weekly", label: "Every week", short: "Weekly" },
	{ value: "monthly", label: "Every month", short: "Monthly" },
] as const

export type Repeat = (typeof REPEATS)[number]["value"]

export const REPEAT_VALUES = REPEATS.map((r) => r.value) as [
	Repeat,
	...Repeat[],
]

/** Sync storage is shared across devices and versions; trust nothing read from it. */
export const isRepeat = (value: unknown): value is Repeat =>
	REPEATS.some((r) => r.value === value)

/** One step on from `date`, keeping its time of day. */
function step(date: Date, repeat: Repeat): Date {
	const y = date.getFullYear()
	const mo = date.getMonth()
	const d = date.getDate()
	const at = (yy: number, mm: number, dd: number) =>
		new Date(yy, mm, dd, date.getHours(), date.getMinutes())

	switch (repeat) {
		case "daily":
			return at(y, mo, d + 1)
		case "weekly":
			return at(y, mo, d + 7)
		case "weekdays": {
			let next = at(y, mo, d + 1)
			while (next.getDay() === 0 || next.getDay() === 6)
				next = at(next.getFullYear(), next.getMonth(), next.getDate() + 1)
			return next
		}
		case "monthly": {
			// The 31st becomes the last day of a shorter month.
			// ponytail: it then stays there (Jan 31 → Feb 28 → Mar 28); keep the
			// original day on the task if that ever matters.
			const last = new Date(y, mo + 2, 0).getDate()
			return at(y, mo + 1, Math.min(d, last))
		}
	}
}

/**
 * When the task is next due after `now`. Steps from the old deadline, so the
 * time of day stays; an overdue task skips the times it missed.
 */
export function nextDue(deadline: Date, repeat: Repeat, now: Date): Date {
	let next = step(deadline, repeat)
	while (next <= now) next = step(next, repeat)
	return next
}
