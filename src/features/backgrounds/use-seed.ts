import { useEffect, useLayoutEffect } from "react"
import { defineStorageItem, useStorageItem } from "@/shared/storage"
import { DEFAULT_SEED, type Seed, seedFromImage } from "./seed"
import { useBackground } from "./use-background"

/**
 * The last sampled image and its seed. The daily photo and your own image
 * have no precomputed seed; without this, every new tab would open on the
 * default hue and shift once the photo had been sampled.
 */
const sampled = defineStorageItem<{ src: string; seed: Seed } | null>(
	"local",
	"dx-seed-sampled",
	null,
)

function apply(seed: Seed) {
	const root = document.documentElement
	root.style.setProperty("--seed-h", String(seed.hue))
	root.style.setProperty("--seed-c", String(seed.chroma))
}

/**
 * Themes the page from the active wallpaper. Call once per page, at the root.
 *
 * Collection photos carry a precomputed seed and apply before paint, before
 * the photo itself has loaded. Other images are sampled once after they load
 * and the result is remembered; a cross-origin image that cannot be read falls
 * back to the default seed.
 */
export function useSeed() {
	const background = useBackground()
	const { active } = background
	const memo = useStorageItem(sampled)
	const loaded = background.loaded && memo.loaded
	const known =
		active.seed ??
		(memo.value?.src === active.src ? memo.value.seed : undefined)

	useLayoutEffect(() => {
		if (!loaded || !known) return
		apply(known)
	}, [loaded, known])

	// biome-ignore lint/correctness/useExhaustiveDependencies: memo.setValue changes identity on every write; depending on it would sample again.
	useEffect(() => {
		if (!loaded) return
		// Turn the hue transition on only after the first real seed lands.
		const id = requestAnimationFrame(() =>
			document.documentElement.setAttribute("data-seeded", ""),
		)
		if (known) return () => cancelAnimationFrame(id)

		let cancelled = false
		const src = active.src
		seedFromImage(src)
			.catch(() => null)
			.then((seed) => {
				if (cancelled) return
				apply(seed ?? DEFAULT_SEED)
				if (seed) void memo.setValue({ src, seed })
			})
		return () => {
			cancelled = true
			cancelAnimationFrame(id)
		}
	}, [loaded, known, active.src])
}
