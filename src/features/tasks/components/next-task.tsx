import { Checkbox } from "@base-ui/react/checkbox"
import { Check } from "lucide-react"
import { useState } from "react"
import { deadlineBadge } from "@/features/tasks/lib/view"
import { useTasksContext } from "@/features/tasks/tasks-context"
import { useNow } from "@/features/tasks/use-now"
import { cn } from "@/shared/lib/utils"

const BADGE_TONE = {
	overdue: "bg-danger-container text-on-danger-container",
	soon: "bg-tonal text-on-tonal",
	normal: "bg-field text-muted",
}

/** How long the tick shows before the next task takes its place. */
const TICK_MS = 450

/**
 * The open task with the earliest deadline, as a chip that continues the date
 * line. Ticking it plays the check, then the next one pops in. Nothing shows
 * when no open task has a deadline.
 */
export function NextTask() {
	const { tasks, toggleTask } = useTasksContext()
	const now = useNow()
	const [ticked, setTicked] = useState<string>()

	// Tasks arrive sorted by deadline, so the first dated open one is next.
	const task = tasks.find((t) => !t.done && t.deadline)
	if (!task) return null

	// Keyed by deadline too: a repeating task stays the same task when it
	// moves on, and must come back unticked.
	const tickKey = `${task.id}:${task.deadline?.getTime()}`
	const done = ticked === tickKey
	const badge = deadlineBadge(task.deadline, now)

	return (
		<>
			<span className="size-1.5 shrink-0 rounded-[2px] bg-white/25" />
			<span
				// Keyed so the next task pops in instead of swapping text in place.
				key={tickKey}
				className="pop-in flex h-9 min-w-0 items-center gap-2.5 rounded-[0.875rem] bg-surface ps-2.5 pe-1.5 text-[15px] [text-shadow:none]"
			>
				<Checkbox.Root
					checked={done}
					onCheckedChange={() => {
						setTicked(tickKey)
						setTimeout(() => toggleTask(task.id), TICK_MS)
					}}
					aria-label={`Done: ${task.title}`}
					className={cn(
						"pressable grid size-[1.125rem] shrink-0 place-items-center rounded-[0.375rem] transition-[background-color,box-shadow] duration-200",
						done
							? "bg-primary text-on-primary"
							: "shadow-[inset_0_0_0_2px_var(--color-muted)]",
					)}
				>
					<Checkbox.Indicator className="transition-[scale,opacity] duration-200 data-starting-style:scale-50 data-starting-style:opacity-0">
						<Check className="size-3" strokeWidth={3.5} />
					</Checkbox.Indicator>
				</Checkbox.Root>
				<span
					className={cn(
						"min-w-0 max-w-[16rem] truncate text-fg transition-colors duration-200",
						done && "text-muted line-through",
					)}
					title={task.title}
				>
					{task.title}
				</span>
				{badge && (
					<span
						className={cn(
							"shrink-0 rounded-[0.5rem] px-2 py-0.5 text-xs font-extrabold tabular-nums",
							BADGE_TONE[badge.tone],
						)}
					>
						{badge.text}
					</span>
				)}
			</span>
		</>
	)
}
