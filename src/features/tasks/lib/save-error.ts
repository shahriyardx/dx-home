/**
 * What to tell the user when a task write is rejected. storage.sync caps one
 * item at 8KB, and all tasks live in one item, so "full" is the likely cause.
 */
export function saveErrorMessage(err: unknown) {
	const text = err instanceof Error ? err.message : String(err)
	return /quota/i.test(text)
		? "Not saved. Your task list is full."
		: "Not saved. Try again."
}
