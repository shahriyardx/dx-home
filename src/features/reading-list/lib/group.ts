import type { ReadingItem } from "@/shared/storage/db"

export type DayGroup = { label: string; items: ReadingItem[] }

const startOfDay = (d: Date) =>
	new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

/**
 * Today, This week (the 6 days before), Earlier — by the local calendar.
 * Keeps the order it is given (newest first); empty groups are left out.
 */
export function groupByDay(items: ReadingItem[], now = new Date()) {
	const today = startOfDay(now)
	const week = startOfDay(
		new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6),
	)
	const groups: DayGroup[] = [
		{ label: "Today", items: [] },
		{ label: "This week", items: [] },
		{ label: "Earlier", items: [] },
	]
	for (const item of items) {
		const t = item.savedAt.getTime()
		groups[t >= today ? 0 : t >= week ? 1 : 2].items.push(item)
	}
	return groups.filter((g) => g.items.length > 0)
}

/** "now", "5m", "2h", "3d", "2w": how long ago it was saved. */
export function ago(date: Date, now = Date.now()) {
	const mins = Math.floor((now - date.getTime()) / 60_000)
	if (mins < 1) return "now"
	if (mins < 60) return `${mins}m`
	if (mins < 24 * 60) return `${Math.floor(mins / 60)}h`
	if (mins < 7 * 24 * 60) return `${Math.floor(mins / (24 * 60))}d`
	return `${Math.floor(mins / (7 * 24 * 60))}w`
}
