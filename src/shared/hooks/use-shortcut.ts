import { useEffect, useRef } from "react"

/** True while the user is typing somewhere, so a bare letter is text, not a command. */
const isTyping = (target: EventTarget | null) =>
	target instanceof HTMLElement &&
	(target.isContentEditable ||
		target.closest("input, textarea, select, [role='dialog']") !== null)

/**
 * A single-key page shortcut, like `/` for search. Ignored while typing and
 * when a modifier is held, so it never fights the browser's own shortcuts.
 * Note: a fresh new tab focuses the address bar, not the page, so these work
 * once the page has focus (any click on it).
 */
export function useShortcut(key: string, handler: () => void) {
	const latest = useRef(handler)
	latest.current = handler

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== key || e.ctrlKey || e.metaKey || e.altKey) return
			if (e.defaultPrevented || isTyping(e.target)) return
			e.preventDefault()
			latest.current()
		}
		document.addEventListener("keydown", onKey)
		return () => document.removeEventListener("keydown", onKey)
	}, [key])
}
