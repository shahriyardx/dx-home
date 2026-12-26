import { ArrowUp, CircleAlert, Plus } from "lucide-react"
import {
	type FormEvent,
	type KeyboardEvent,
	useEffect,
	useRef,
	useState,
} from "react"
import { useTasksContext } from "@/features/tasks/tasks-context"
import { useShortcut } from "@/shared/hooks/use-shortcut"
import { cn } from "@/shared/lib/utils"
import type { Repeat } from "@/features/tasks/lib/repeat"
import { saveErrorMessage } from "@/features/tasks/lib/save-error"
import { DateChip, RepeatChip, TimeChip } from "./deadline-picker"

/** The date popover renders in a portal; clicks and keys inside it are ours. */
const inPopover = (target: EventTarget | null) =>
	target instanceof Element && !!target.closest('[role="dialog"]')

/**
 * Opens the box. If it is on screen it opens now; if not (the calendar is
 * showing), the flag makes it open as soon as it mounts.
 */
let composeOnMount = false
const COMPOSE = "dx-compose-task"
export const requestCompose = () => {
	composeOnMount = true
	window.dispatchEvent(new Event(COMPOSE))
}

/**
 * A one-line "Add a task" field that grows in place into name, note, and
 * deadline. It is one element the whole time, so opening is a morph, not a
 * swap. Enter adds and stays open for the next one; Esc closes. A click
 * outside closes it only while nothing has been typed, so a stray click never
 * throws work away.
 */
export function QuickAdd() {
	const { tasks, addTask, clearDone } = useTasksContext()
	// Set when a save is rejected; the typed task stays so nothing is lost.
	const [error, setError] = useState<string>()
	const [open, setOpen] = useState(false)
	const [title, setTitle] = useState("")
	const [note, setNote] = useState("")
	const [deadline, setDeadline] = useState<Date>()
	const [repeat, setRepeat] = useState<Repeat>()
	const formRef = useRef<HTMLFormElement>(null)
	const titleRef = useRef<HTMLInputElement>(null)

	const empty = !title.trim() && !note.trim() && !deadline

	const compose = () => {
		setOpen(true)
		titleRef.current?.focus()
	}
	useShortcut("n", compose)
	// biome-ignore lint/correctness/useExhaustiveDependencies: mount only.
	useEffect(() => {
		const onRequest = () => {
			composeOnMount = false
			compose()
		}
		if (composeOnMount) onRequest()
		window.addEventListener(COMPOSE, onRequest)
		return () => window.removeEventListener(COMPOSE, onRequest)
	}, [])

	const close = () => {
		setTitle("")
		setNote("")
		setDeadline(undefined)
		setRepeat(undefined)
		setOpen(false)
		titleRef.current?.blur()
	}

	useEffect(() => {
		if (!open || !empty) return
		const onDown = (e: PointerEvent) => {
			if (formRef.current?.contains(e.target as Node) || inPopover(e.target))
				return
			setOpen(false)
			titleRef.current?.blur()
		}
		document.addEventListener("pointerdown", onDown)
		return () => document.removeEventListener("pointerdown", onDown)
	}, [open, empty])

	const save = async () => {
		const t = title.trim()
		if (!t) return
		try {
			await addTask({
				title: t,
				description: note.trim() || undefined,
				deadline,
				repeat,
			})
		} catch (err) {
			setError(saveErrorMessage(err))
			return
		}
		setError(undefined)
		setTitle("")
		setNote("")
		setDeadline(undefined)
		setRepeat(undefined)
		titleRef.current?.focus()
	}

	const submit = (e: FormEvent) => {
		e.preventDefault()
		void save()
	}

	/** Makes room, then tries the same task again. */
	const clearAndRetry = async () => {
		try {
			await clearDone()
		} catch (err) {
			setError(saveErrorMessage(err))
			return
		}
		await save()
	}

	const hasDone = tasks.some((task) => task.done)

	const onKeyDown = (e: KeyboardEvent) => {
		// React bubbles portal events through the tree: Esc in the date popover
		// would otherwise close this box too.
		if (e.key === "Escape" && !inPopover(e.target)) close()
	}

	return (
		<>
			<form
				ref={formRef}
				onSubmit={submit}
				onKeyDown={onKeyDown}
				onClick={() => {
					if (open) return
					setOpen(true)
					titleRef.current?.focus()
				}}
				className={cn(
					"bg-field transition-[border-radius,background-color] duration-300",
					open
						? "rounded-[1.375rem]"
						: "cursor-text rounded-[1rem] hover:bg-field-hover",
				)}
			>
				<div
					className={cn(
						"flex items-center transition-[padding,height] duration-300",
						open ? "h-11 px-4 pt-1" : "h-12 px-3.5",
					)}
				>
					<Plus
						aria-hidden="true"
						className={cn(
							"shrink-0 text-primary transition-[width,margin,opacity] duration-300",
							open ? "me-0 w-0 opacity-0" : "me-2.5 w-[1.125rem] opacity-100",
						)}
					/>
					<input
						ref={titleRef}
						value={title}
						onChange={(e) => {
							setTitle(e.target.value)
							setError(undefined)
						}}
						onFocus={() => setOpen(true)}
						placeholder={open ? "Task name" : "Add a task"}
						aria-label="Task name"
						className="w-full min-w-0 bg-transparent text-[15px] font-semibold text-fg outline-none placeholder:font-normal placeholder:text-muted/80"
					/>
				</div>

				<div className={cn("collapsible", open && "expanded")} inert={!open}>
					<div className="min-h-0 overflow-hidden">
						<div className="px-4 pb-3">
							<input
								value={note}
								onChange={(e) => setNote(e.target.value)}
								placeholder="Note"
								aria-label="Note"
								className="w-full bg-transparent text-sm text-fg outline-none placeholder:text-muted/70"
							/>
							<div className="mt-3.5 flex items-center gap-1.5">
								<DateChip value={deadline} onChange={setDeadline} />
								{/* A time or a repeat means nothing without a day, so they wait for one. */}
								{deadline && (
									<>
										<span className="pop-in">
											<TimeChip value={deadline} onChange={setDeadline} />
										</span>
										<span className="pop-in">
											<RepeatChip value={repeat} onChange={setRepeat} />
										</span>
									</>
								)}
								<button
									type="submit"
									title="Add task"
									disabled={!title.trim()}
									className="pressable ms-auto grid size-9 place-items-center rounded-[0.875rem] bg-primary text-on-primary transition-[opacity,scale] duration-300 disabled:scale-90 disabled:opacity-40"
								>
									<ArrowUp className="size-[1.125rem]" strokeWidth={2.4} />
								</button>
							</div>
						</div>
					</div>
				</div>
			</form>
			{error && (
				<div
					role="alert"
					className="pop-in mt-2.5 flex items-center gap-2.5 rounded-[1rem] bg-danger-container py-2 ps-3.5 pe-2 text-sm font-semibold text-on-danger-container"
				>
					<CircleAlert className="size-4 shrink-0" />
					<span className="flex-1">
						{error}
						{!hasDone && error.includes("full") && (
							<span className="font-normal"> Delete a task to make room.</span>
						)}
					</span>
					{hasDone && (
						<button
							type="button"
							onClick={clearAndRetry}
							className="pressable h-8 shrink-0 rounded-[0.75rem] bg-on-danger-container px-3 text-[13px] font-bold text-danger-container"
						>
							Clear done
						</button>
					)}
				</div>
			)}
		</>
	)
}
