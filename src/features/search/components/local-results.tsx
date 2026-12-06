import { format } from "date-fns"
import { BookOpen, Bookmark, ListTodo, Search } from "lucide-react"
import { Fragment, useMemo } from "react"
import { useBookmarks } from "@/features/bookmarks"
import { useReadingList } from "@/features/reading-list"
import { useTasksContext } from "@/features/tasks"
import {
	type LocalGroup,
	type LocalResult,
	matchLocal,
} from "@/features/search/lib/local"
import { cn, isSafeWebUrl } from "@/shared/lib/utils"

const ICON: Record<LocalGroup, typeof Bookmark> = {
	Bookmarks: Bookmark,
	Tasks: ListTodo,
	"Reading list": BookOpen,
}

/** The user's bookmarks, open tasks and reading list matching `query`. */
export function useLocalResults(query: string) {
	const { items } = useBookmarks()
	const { tasks } = useTasksContext()
	const { items: reading } = useReadingList()

	return useMemo(
		() =>
			matchLocal(query, {
				bookmarks: items.flatMap((item) =>
					item.kind === "bookmark"
						? [item.bookmark]
						: item.items.map((b) => ({ ...b, folder: item.folder.name })),
				),
				tasks: tasks
					.filter((t) => !t.done)
					.map((t) => ({
						id: t.id,
						title: t.title,
						when: t.deadline ? format(t.deadline, "EEE, MMM d") : undefined,
					})),
				reading,
			}),
		[query, items, tasks, reading],
	)
}

/**
 * Opens a result: a link like clicking its tile (same tab), a task by
 * scrolling it into view in the task panel and flashing it.
 */
export function openResult(result: LocalResult) {
	if (result.url) {
		if (isSafeWebUrl(result.url)) window.location.assign(result.url)
		return
	}
	// ponytail: only finds the task if the panel shows it (the list view, or
	// the calendar's next 7 days); switch the panel to the list if that matters.
	const row = document.querySelector<HTMLElement>(
		`[data-task-id="${CSS.escape(result.taskId ?? "")}"]`,
	)
	if (!row) return
	row.scrollIntoView({ block: "center", behavior: "smooth" })
	row.animate(
		[
			{ boxShadow: "0 0 0 2px var(--color-primary)" },
			{ boxShadow: "0 0 0 2px transparent" },
		],
		{ duration: 1400, easing: "ease-out" },
	)
}

/** The typed text in bold wherever it appears in a title. */
function Highlight({ text, query }: { text: string; query: string }) {
	const q = query.trim()
	const i = text.toLowerCase().indexOf(q.toLowerCase())
	if (!q || i < 0) return <>{text}</>
	return (
		<>
			{text.slice(0, i)}
			<b className="font-extrabold">{text.slice(i, i + q.length)}</b>
			{text.slice(i + q.length)}
		</>
	)
}

type Props = {
	query: string
	results: LocalResult[]
	/** Index into results; `results.length` is the web search row. */
	selected: number
	onHover: (index: number) => void
	onPick: (index: number) => void
}

export function LocalResults({
	query,
	results,
	selected,
	onHover,
	onPick,
}: Props) {
	const row = (on: boolean) =>
		cn(
			"flex h-10 w-full items-center gap-3 rounded-[0.875rem] px-3 text-left text-sm",
			on && "bg-field",
		)

	return (
		<div
			role="listbox"
			className="elevated fade-in absolute top-full right-0 left-0 z-20 mt-2 rounded-menu bg-overlay p-1.5 text-fg"
		>
			{results.map((r, i) => {
				const Icon = ICON[r.group]
				const head = i === 0 || results[i - 1].group !== r.group
				return (
					<Fragment key={r.key}>
						{head && (
							<p className="px-3 pt-2 pb-1 text-xs font-bold text-muted">
								{r.group}
							</p>
						)}
						<button
							type="button"
							role="option"
							aria-selected={selected === i}
							// mousedown, not click: the input would blur first and close the list.
							onMouseDown={(e) => {
								e.preventDefault()
								onPick(i)
							}}
							onMouseEnter={() => onHover(i)}
							className={row(selected === i)}
						>
							<Icon className="size-4 shrink-0 text-primary" />
							<span className="min-w-0 flex-1 truncate font-medium">
								<Highlight text={r.title} query={query} />
							</span>
							<span className="shrink-0 text-xs text-muted">{r.meta}</span>
						</button>
					</Fragment>
				)
			})}
			<div className="mx-2 my-1.5 h-px bg-field" />
			<button
				type="button"
				role="option"
				aria-selected={selected === results.length}
				onMouseDown={(e) => {
					e.preventDefault()
					onPick(results.length)
				}}
				onMouseEnter={() => onHover(results.length)}
				className={row(selected === results.length)}
			>
				<Search className="size-4 shrink-0 text-primary" />
				<span className="min-w-0 flex-1 truncate font-medium">
					Search the web for “{query.trim()}”
				</span>
				{selected === results.length && (
					<span className="shrink-0 text-xs text-muted">Enter ↵</span>
				)}
			</button>
		</div>
	)
}
