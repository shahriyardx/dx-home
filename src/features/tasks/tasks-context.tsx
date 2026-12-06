import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useRef,
	type ReactNode,
} from "react"
import { createId } from "@paralleldrive/cuid2"
import { defineStorageItem, useStorageItem } from "@/shared/storage"
import { pruneDone } from "@/features/tasks/lib/prune"
import { isRepeat, nextDue, type Repeat } from "@/features/tasks/lib/repeat"
import type { TaskType } from "@/features/tasks/schema"

export interface Task {
	id: string
	title: string
	description?: string
	done: boolean
	/** When it was ticked; done tasks are cleared 7 days after this. */
	doneAt?: Date
	deadline?: Date
	/** Ticking moves the deadline on instead of marking it done. */
	repeat?: Repeat
	createdAt: Date
}

/** What actually lands in storage: chrome.storage JSON-encodes, so no Dates. */
interface StoredTask {
	id: string
	title: string
	description?: string
	done: boolean
	doneAt?: string
	deadline?: string
	repeat?: string
	createdAt: string
}

export const tasksItem = defineStorageItem<Task[], StoredTask[]>(
	"sync",
	"dx-tasks",
	[],
	{
		serialize: (tasks) =>
			tasks.map((task) => ({
				...task,
				doneAt: task.doneAt?.toISOString(),
				deadline: task.deadline?.toISOString(),
				createdAt: task.createdAt.toISOString(),
			})),
		deserialize: (raw) =>
			raw.map((task) => ({
				...task,
				doneAt: task.doneAt ? new Date(task.doneAt) : undefined,
				deadline: task.deadline ? new Date(task.deadline) : undefined,
				repeat: isRepeat(task.repeat) ? task.repeat : undefined,
				createdAt: new Date(task.createdAt),
			})),
	},
)

interface TasksContextValue {
	tasks: Task[]
	addTask: (values: TaskType) => Promise<void>
	updateTask: (id: string, values: TaskType) => Promise<void>
	deleteTask: (id: string) => Promise<void>
	toggleTask: (id: string) => Promise<void>
	/** Deletes every done task, to make room when the list is full. */
	clearDone: () => Promise<void>
}

const TasksContext = createContext<TasksContextValue | null>(null)

function sortTasks(tasks: Task[]): Task[] {
	return [...tasks].sort((a, b) => {
		if (a.deadline && b.deadline)
			return a.deadline.getTime() - b.deadline.getTime()
		if (a.deadline) return -1
		if (b.deadline) return 1
		return b.createdAt.getTime() - a.createdAt.getTime()
	})
}

export function TasksProvider({ children }: { children: ReactNode }) {
	const { value: stored, setValue, loaded } = useStorageItem(tasksItem)
	const tasks = sortTasks(stored)
	// The list every action builds on. Set on each write, not only on render,
	// so back-to-back actions (clear done, then add) see each other's result
	// instead of the list from before the first one.
	const current = useRef(stored)
	current.current = stored

	// storage.sync caps a single item at QUOTA_BYTES_PER_ITEM (8KB). Surfacing
	// the rejection matters: swallowing it loses the task with no sign that
	// anything went wrong.
	const write = useCallback(
		async (next: Task[]) => {
			const before = current.current
			current.current = next
			try {
				await setValue(next)
			} catch (err) {
				current.current = before
				console.error("[dx-home] could not save tasks", err)
				throw err
			}
		},
		[setValue],
	)

	// Done tasks are cleared a week after they were ticked, so the 8KB item
	// never fills up with old ones. Runs once per page, after the first read.
	const pruned = useRef(false)
	useEffect(() => {
		if (!loaded || pruned.current) return
		pruned.current = true
		const next = pruneDone(stored, new Date())
		if (next !== stored) void write(next)
	}, [loaded, stored, write])

	const addTask = useCallback(
		async (values: TaskType) => {
			await write([
				...current.current,
				{
					id: createId(),
					title: values.title,
					description: values.description,
					done: false,
					deadline: values.deadline,
					repeat: values.deadline ? values.repeat : undefined,
					createdAt: new Date(),
				},
			])
		},
		[write],
	)

	const updateTask = useCallback(
		async (id: string, values: TaskType) => {
			await write(
				current.current.map((task) =>
					task.id === id
						? {
								...task,
								title: values.title,
								description: values.description,
								deadline: values.deadline,
								repeat: values.deadline ? values.repeat : undefined,
							}
						: task,
				),
			)
		},
		[write],
	)

	const deleteTask = useCallback(
		async (id: string) => {
			await write(current.current.filter((task) => task.id !== id))
		},
		[write],
	)

	const toggleTask = useCallback(
		async (id: string) => {
			await write(
				current.current.map((task) =>
					task.id !== id
						? task
						: task.repeat && task.deadline && !task.done
							? // Repeating: on to the next time it is due, still open.
								{
									...task,
									deadline: nextDue(task.deadline, task.repeat, new Date()),
								}
							: {
									...task,
									done: !task.done,
									doneAt: task.done ? undefined : new Date(),
								},
				),
			)
		},
		[write],
	)

	const clearDone = useCallback(
		() => write(current.current.filter((task) => !task.done)),
		[write],
	)

	return (
		<TasksContext.Provider
			value={{ tasks, addTask, updateTask, deleteTask, toggleTask, clearDone }}
		>
			{children}
		</TasksContext.Provider>
	)
}

export function useTasksContext() {
	const ctx = useContext(TasksContext)
	if (!ctx) throw new Error("useTasksContext must be used within TasksProvider")
	return ctx
}
