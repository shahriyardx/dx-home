import {
	type PointerEvent as ReactPointerEvent,
	type RefObject,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react"
import { moveKey } from "./order"

/** Pixels the pointer must travel before a press becomes a drag. */
const THRESHOLD = 6
/** How long the pointer rests on a tile before anything happens to it. */
const DWELL = 160
const MS = 300
const EASE = "var(--ease-expressive)"

type Options<T> = {
	items: T[]
	keyOf: (item: T) => string
	onReorder: (items: T[]) => unknown
	/** Resting on the middle of a tile combines the two (makes or fills a folder). */
	canCombine?: (dragged: T, target: T) => boolean
	onCombine?: (dragged: T, target: T, items: T[]) => unknown
	/** Dropping outside this box calls onDropOutside instead (out of a folder). */
	bounds?: RefObject<HTMLElement | null>
	onDropOutside?: (dragged: T) => unknown
}

type Hover = { key: string; center: boolean }

/**
 * Pointer drag for a wrapping row of tiles. The tile lifts and follows the
 * cursor; others slide out of its way (FLIP: measure, reorder, play the
 * difference back). Nothing happens until the pointer rests on a tile for a
 * moment — then the middle of a tile combines, its edge reorders — so
 * sweeping across the row does not shuffle everything on the way.
 *
 * After a drop the preview order stays up until the database answers with
 * the saved one; clearing it sooner flashes the old order.
 */
export function useDragSort<T>(options: Options<T>) {
	const { items, keyOf } = options
	const [preview, setPreview] = useState<T[]>()
	const [gone, setGone] = useState<string>()
	const [dragKey, setDragKey] = useState<string>()
	const [combineKey, setCombineKey] = useState<string>()

	const opts = useRef(options)
	opts.current = options
	const container = useRef<HTMLDivElement>(null)
	const tiles = useRef(new Map<string, HTMLElement>())
	const before = useRef<Map<string, DOMRect> | null>(null)
	const dragging = useRef<string | null>(null)
	const settling = useRef(false)
	// The click that ends a drag must not open the link.
	const swallowClick = useRef(false)

	const base = preview ?? items
	const shown = gone ? base.filter((i) => keyOf(i) !== gone) : base

	// The database answered a drop: the preview has done its job.
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs when new items arrive.
	useEffect(() => {
		if (!settling.current) return
		settling.current = false
		setPreview(undefined)
		setGone(undefined)
	}, [items])

	/** Where every tile is on screen right now, mid-slide included. */
	const measure = () => {
		before.current = new Map(
			[...tiles.current].map(([k, el]) => [k, el.getBoundingClientRect()]),
		)
	}

	// FLIP: start each moved tile from where it was and slide it to its slot.
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs after each new order.
	useLayoutEffect(() => {
		const old = before.current
		if (!old) return
		before.current = null
		for (const [k, el] of tiles.current) {
			if (k === dragging.current) continue
			const from = old.get(k)
			if (!from) continue
			el.style.transition = "none"
			el.style.transform = ""
			const to = el.getBoundingClientRect()
			const dx = from.left - to.left
			const dy = from.top - to.top
			if (!dx && !dy) continue
			el.style.transform = `translate(${dx}px, ${dy}px)`
			el.getBoundingClientRect() // commit the start position
			el.style.transition = `transform ${MS}ms ${EASE}`
			el.style.transform = ""
		}
	}, [shown])

	const onPointerDown = (e: ReactPointerEvent, key: string) => {
		if (e.button !== 0) return
		const el = tiles.current.get(key)
		const box = container.current
		if (!el || !box) return
		const start = el.getBoundingClientRect()
		const grabX = e.clientX - start.left
		const grabY = e.clientY - start.top
		const startX = e.clientX
		const startY = e.clientY
		let x = startX
		let y = startY
		let moved = false
		let list = shown
		let hover: Hover | null = null
		let combine: string | undefined
		let timer: ReturnType<typeof setTimeout> | undefined

		/** Puts the lifted tile under the cursor, relative to its current slot. */
		const follow = () => {
			const b = box.getBoundingClientRect()
			const dx = x - b.left - grabX - el.offsetLeft
			const dy = y - b.top - grabY - el.offsetTop
			el.style.transform = `translate(${dx}px, ${dy}px) scale(1.08)`
		}

		/** The tile slot under the cursor (its place without any slide), and whether it is the middle. */
		const hoverAt = (): Hover | null => {
			const b = box.getBoundingClientRect()
			const px = x - b.left
			const py = y - b.top
			for (const [k, other] of tiles.current) {
				if (k === key) continue
				const l = other.offsetLeft
				const t = other.offsetTop
				const w = other.offsetWidth
				const h = other.offsetHeight
				if (px < l || px > l + w || py < t || py > t + h) continue
				const center =
					px > l + w * 0.25 && px < l + w * 0.75 && py < t + h * 0.7
				return { key: k, center }
			}
			return null
		}

		const decide = () => {
			timer = undefined
			if (!hover) return
			const o = opts.current
			const dragged = list.find((i) => o.keyOf(i) === key)
			const target = list.find((i) => o.keyOf(i) === hover?.key)
			if (!dragged || !target) return
			if (hover.center && o.canCombine?.(dragged, target)) {
				combine = hover.key
				setCombineKey(hover.key)
				return
			}
			const next = moveKey(list, o.keyOf, key, hover.key)
			if (next === list) return
			measure()
			list = next
			setPreview(next)
			// Its slot moved; keep it under the cursor once the new order lays out.
			requestAnimationFrame(follow)
		}

		const onMove = (ev: PointerEvent) => {
			x = ev.clientX
			y = ev.clientY
			if (!moved) {
				if (Math.hypot(x - startX, y - startY) < THRESHOLD) return
				moved = true
				dragging.current = key
				setDragKey(key)
				setPreview(list)
				el.style.transition = "none"
				el.style.zIndex = "10"
			}
			follow()

			const next = hoverAt()
			if (next?.key === hover?.key && next?.center === hover?.center) return
			hover = next
			clearTimeout(timer)
			if (combine && (next?.key !== combine || !next.center)) {
				combine = undefined
				setCombineKey(undefined)
			}
			if (next) timer = setTimeout(decide, DWELL)
		}

		const finish = (save: boolean) => {
			window.removeEventListener("pointermove", onMove)
			window.removeEventListener("pointerup", onUp)
			window.removeEventListener("pointercancel", onCancel)
			window.removeEventListener("keydown", onKey, true)
			clearTimeout(timer)
			dragging.current = null
			if (!moved) return

			// The click (if any) fires right after pointerup; drop the flag after
			// it, so a drop outside any tile does not eat the next real click.
			swallowClick.current = true
			setTimeout(() => {
				swallowClick.current = false
			}, 0)
			setCombineKey(undefined)

			const o = opts.current
			const dragged = list.find((i) => o.keyOf(i) === key)
			const target = combine
				? list.find((i) => o.keyOf(i) === combine)
				: undefined
			const area = o.bounds?.current?.getBoundingClientRect()
			const outside =
				area &&
				(x < area.left || x > area.right || y < area.top || y > area.bottom)

			const reset = () =>
				setTimeout(() => {
					el.style.zIndex = ""
					el.style.opacity = ""
					el.style.transition = ""
					setDragKey(undefined)
				}, MS)

			if (save && dragged && (target || (outside && o.onDropOutside))) {
				// It leaves the row: shrink away where it is, close the gap.
				el.style.transition = `transform ${MS}ms ${EASE}, opacity ${MS}ms ${EASE}`
				el.style.transform += " scale(0.4)"
				el.style.opacity = "0"
				measure()
				settling.current = true
				setGone(key)
				if (target) void o.onCombine?.(dragged, target, list)
				else void o.onDropOutside?.(dragged)
				reset()
				return
			}

			const changed =
				list.length !== o.items.length ||
				list.some((item, i) => o.keyOf(item) !== o.keyOf(o.items[i]))
			if (save && changed) {
				settling.current = true
				void o.onReorder(list)
			} else {
				if (changed) measure()
				setPreview(undefined)
			}
			// Glide from under the cursor into the slot.
			el.style.transition = `transform ${MS}ms ${EASE}`
			el.style.transform = ""
			reset()
		}
		const onUp = () => finish(true)
		const onCancel = () => finish(false)
		const onKey = (ev: KeyboardEvent) => {
			if (ev.key !== "Escape" || !moved) return
			// Ours: an open folder would otherwise close on the same key.
			ev.stopPropagation()
			finish(false)
		}

		window.addEventListener("pointermove", onMove)
		window.addEventListener("pointerup", onUp)
		window.addEventListener("pointercancel", onCancel)
		window.addEventListener("keydown", onKey, true)
	}

	/** Spread onto each tile's wrapper. */
	const bind = (key: string) => ({
		ref: (el: HTMLElement | null) => {
			if (el) tiles.current.set(key, el)
			else tiles.current.delete(key)
		},
		onPointerDown: (e: ReactPointerEvent) => onPointerDown(e, key),
		onClickCapture: (e: React.MouseEvent) => {
			if (!swallowClick.current) return
			e.preventDefault()
			e.stopPropagation()
		},
	})

	return { shown, dragKey, combineKey, container, bind }
}
