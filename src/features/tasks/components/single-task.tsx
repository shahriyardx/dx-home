import { Checkbox } from "@base-ui/react/checkbox"
import { format } from "date-fns"
import { Check, Pencil, Repeat, Trash } from "lucide-react"
import { useEffect, useState } from "react"
import { addDays, sameDay } from "@/features/tasks/lib/deadline"
import { nextDue } from "@/features/tasks/lib/repeat"
import { deadlineBadge } from "@/features/tasks/lib/view"
import type { Task } from "@/features/tasks/tasks-context"
import { useTasksContext } from "@/features/tasks/tasks-context"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { Dialog, DialogContent } from "@/shared/ui/dialog"
import TaskForm from "./task-form"

type Props = {
	task: Task
	/** Passed down so one ticking clock in the list drives every badge. */
	now: Date
}

/** Matches the collapsible transition in tailwind.css. */
const LEAVE_MS = 320
/** How long a ticked repeating task shows when it comes back. */
const NEXT_MS = 900

/** "4:30 PM" today, "Mon 4:30 PM" this week, "Dec 14" further out. */
const whenLabel = (date: Date, now: Date) =>
	sameDay(date, now)
		? format(date, "h:mm a")
		: date < addDays(now, 7)
			? format(date, "EEE h:mm a")
			: format(date, "MMM d")

const BADGE_TONE = {
	overdue: "bg-danger-container text-on-danger-container",
	soon: "bg-tonal text-on-tonal",
	normal: "bg-surface text-muted",
}

const SingleTask = ({ task, now }: Props) => {
	const { deleteTask, updateTask, toggleTask } = useTasksContext()
	const [editOpen, setEditOpen] = useState(false)
	const [descExpanded, setDescExpanded] = useState(false)
	// Ticking or deleting first plays the change here, then folds the row
	// away, and only then commits — otherwise the row would vanish mid-click
	// as it jumps to another group.
	const [done, setDone] = useState(task.done)
	const [leaving, setLeaving] = useState(false)
	// A ticked repeating task: when it comes back, shown before it moves there.
	const [next, setNext] = useState<Date>()

	// Lists that keep the row (a calendar day shows done tasks too) reopen it,
	// and a repeating task that moved on starts fresh.
	const due = task.deadline?.getTime()
	// biome-ignore lint/correctness/useExhaustiveDependencies: reset when the task changes.
	useEffect(() => {
		setDone(task.done)
		setLeaving(false)
		setNext(undefined)
	}, [task.done, due])

	const leave = (commit: () => void) => {
		setLeaving(true)
		setTimeout(commit, LEAVE_MS)
	}

	const badge = done ? null : deadlineBadge(task.deadline, now)

	const tick = () => {
		if (task.repeat && task.deadline && !done) {
			setDone(true)
			setNext(nextDue(task.deadline, task.repeat, new Date()))
			setTimeout(() => leave(() => toggleTask(task.id)), NEXT_MS)
			return
		}
		setDone(!done)
		leave(() => toggleTask(task.id))
	}

	return (
		<div className={cn("collapsible", !leaving && "expanded")}>
			<div className="min-h-0 overflow-hidden">
				<div
					data-task-id={task.id}
					className="group pop-in flex items-center gap-3 rounded-[1.25rem] bg-field px-3.5 py-3 transition-colors hover:bg-field-hover"
				>
					<Checkbox.Root
						checked={done}
						onCheckedChange={tick}
						aria-label={task.title}
						className={cn(
							"pressable grid size-5 shrink-0 place-items-center rounded-[0.4375rem] transition-[background-color,box-shadow] duration-200",
							done
								? "bg-primary text-on-primary"
								: "bg-surface shadow-[inset_0_0_0_2px_var(--color-muted)]",
						)}
					>
						<Checkbox.Indicator className="transition-[scale,opacity] duration-200 data-ending-style:scale-50 data-ending-style:opacity-0 data-starting-style:scale-50 data-starting-style:opacity-0">
							<Check className="size-3.5" strokeWidth={3} />
						</Checkbox.Indicator>
					</Checkbox.Root>

					<div className="min-w-0 flex-1">
						<p
							className={cn(
								"text-sm font-semibold transition-colors duration-200",
								done && "text-muted line-through",
							)}
						>
							{task.title}
						</p>
						{task.description && (
							<button
								type="button"
								onClick={() => setDescExpanded((prev) => !prev)}
								className={cn(
									"mt-0.5 block w-full text-left text-xs text-muted",
									!descExpanded && "line-clamp-1",
								)}
							>
								{task.description}
							</button>
						)}
					</div>

					{next && (
						<span className="pop-in flex shrink-0 items-center gap-1.5 rounded-[0.625rem] bg-tonal px-2 py-0.5 text-xs font-bold text-on-tonal tabular-nums">
							<Repeat className="size-3.5" strokeWidth={2.5} />
							Next: {whenLabel(next, now)}
						</span>
					)}
					{task.repeat && badge && (
						<Repeat
							aria-label="Repeats"
							className="-me-1 size-4 shrink-0 text-muted group-focus-within:hidden group-hover:hidden"
						/>
					)}
					{/* The badge gives way to the actions on hover, in the same spot. */}
					{badge && (
						<span
							className={cn(
								"shrink-0 rounded-[0.625rem] px-2 py-0.5 text-xs font-bold tabular-nums group-focus-within:hidden group-hover:hidden",
								BADGE_TONE[badge.tone],
							)}
						>
							{badge.text}
						</span>
					)}
					{/* -my-1.5 brings the 2rem buttons down to the 1.25rem text line, so the row
					    keeps its height on hover instead of growing 4px. */}
					<div className="-my-1.5 -me-1.5 hidden gap-1 group-focus-within:flex group-hover:flex">
						<Button
							variant="ghost"
							size="icon-sm"
							title="Edit"
							onClick={() => setEditOpen(true)}
						>
							<Pencil />
						</Button>
						<Button
							variant="ghost"
							size="icon-sm"
							title="Delete"
							className="hover:text-danger"
							onClick={() => leave(() => deleteTask(task.id))}
						>
							<Trash />
						</Button>
					</div>
				</div>
			</div>

			<Dialog open={editOpen} onOpenChange={setEditOpen}>
				<DialogContent title="Edit task">
					<TaskForm
						onSuccess={() => setEditOpen(false)}
						defaultValues={{
							title: task.title,
							description: task.description || "",
							deadline: task.deadline,
							repeat: task.repeat,
						}}
						onSubmit={async (values) => {
							await updateTask(task.id, values)
						}}
					/>
				</DialogContent>
			</Dialog>
		</div>
	)
}

export default SingleTask
