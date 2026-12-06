/**
 * Finds the user's own things for the search bar: bookmarks (folders
 * included), open tasks and the reading list. Pure, so it is tested without
 * React. A title that starts with the query ranks first, then one with a word
 * that does, then one that merely contains it; a site address match comes last.
 */

export type LocalGroup = "Bookmarks" | "Tasks" | "Reading list"

export type LocalResult = {
	group: LocalGroup
	key: string
	title: string
	/** Grey text on the right: the site, the folder, or the due date. */
	meta: string
	/** Bookmarks and reading list open this. */
	url?: string
	/** Tasks are shown in the panel instead. */
	taskId?: string
}

type Candidate = Omit<LocalResult, "group"> & { haystack?: string }

const host = (url: string) => {
	try {
		return new URL(url).hostname.replace(/^www\./, "")
	} catch {
		return ""
	}
}

function score(c: Candidate, q: string): number | null {
	const title = c.title.toLowerCase()
	if (title.startsWith(q)) return 0
	if (title.split(/[\s\-—_/.]+/).some((w) => w.startsWith(q))) return 1
	if (title.includes(q)) return 2
	if (c.haystack?.includes(q)) return 3
	return null
}

function rank(group: LocalGroup, list: Candidate[], q: string, limit: number) {
	return list
		.map((c) => ({ c, s: score(c, q) }))
		.filter((x): x is { c: Candidate; s: number } => x.s !== null)
		.sort((a, b) => a.s - b.s || a.c.title.length - b.c.title.length)
		.slice(0, limit)
		.map(({ c: { haystack: _, ...rest } }) => ({ group, ...rest }))
}

export function matchLocal(
	query: string,
	data: {
		bookmarks: { id: number; label: string; url: string; folder?: string }[]
		tasks: { id: string; title: string; when?: string }[]
		reading: { id: number; title: string; url: string }[]
	},
	perGroup = 3,
): LocalResult[] {
	const q = query.trim().toLowerCase()
	if (q.length < 2) return []
	return [
		...rank(
			"Bookmarks",
			data.bookmarks.map((b) => ({
				key: `b${b.id}`,
				title: b.label,
				meta: b.folder ? `in ${b.folder}` : host(b.url),
				url: b.url,
				haystack: host(b.url),
			})),
			q,
			perGroup,
		),
		...rank(
			"Tasks",
			data.tasks.map((t) => ({
				key: `t${t.id}`,
				title: t.title,
				meta: t.when ?? "",
				taskId: t.id,
			})),
			q,
			perGroup,
		),
		...rank(
			"Reading list",
			data.reading.map((r) => ({
				key: `r${r.id}`,
				title: r.title,
				meta: host(r.url),
				url: r.url,
				haystack: host(r.url),
			})),
			q,
			perGroup,
		),
	]
}
