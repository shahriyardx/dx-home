import type { Task } from "@/features/tasks/tasks-context"

export const KEEP_DONE_DAYS = 7

/**
 * Drops tasks that were ticked more than a week ago. A done task with no
 * `doneAt` (ticked before the field existed) is stamped `now`, so it gets a
 * full week rather than vanishing on update. Returns the same array when
 * nothing changed, so callers can skip the write.
 */
export function pruneDone(tasks: Task[], now: Date): Task[] {
	const cutoff = now.getTime() - KEEP_DONE_DAYS * 24 * 60 * 60 * 1000
	let changed = false
	const next: Task[] = []
	for (const task of tasks) {
		if (!task.done) next.push(task)
		else if (!task.doneAt) {
			next.push({ ...task, doneAt: now })
			changed = true
		} else if (task.doneAt.getTime() >= cutoff) next.push(task)
		else changed = true
	}
	return changed ? next : tasks
}
