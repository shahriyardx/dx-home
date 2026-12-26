import { defineStorageItem, useStorageItem } from "@/shared/storage"
import { isSafeImageUrl } from "@/shared/lib/utils"
import { COLLECTION, fullUrl } from "./collection"
import type { Seed } from "./seed"

export interface ActiveBackground {
	id: string
	name: string
	/** A collection photo URL (see image-cache.ts), or the user's own image. */
	src: string
	/** Collection photos carry one. Others are sampled at runtime (use-seed.ts). */
	seed?: Seed
	credit?: string
}

/**
 * A collection id. A new install starts on the first one, and an id that is
 * no longer in the collection reads as that one too — including "daily", left
 * by the photo of the day, removed after 0.5.1.
 */
export const backgroundChoice = defineStorageItem<string>(
	"local",
	"dx-background",
	COLLECTION[0].id,
)

export const customBackground = defineStorageItem<string | null, unknown>(
	"local",
	"dx-background-custom",
	null,
	{
		// Validated on read, not only where it is written: a URL stored before
		// this check existed — or by an older version — must not become live.
		deserialize: (url) =>
			typeof url === "string" && isSafeImageUrl(url) ? url : null,
	},
)

export function useBackground() {
	const {
		value: choice,
		setValue: setChoice,
		loaded: choiceLoaded,
	} = useStorageItem(backgroundChoice)
	const {
		value: customUrl,
		setValue: setCustomUrl,
		loaded: customLoaded,
	} = useStorageItem(customBackground)
	const loaded = choiceLoaded && customLoaded

	const picked = COLLECTION.find((w) => w.id === choice) ?? COLLECTION[0]

	const active: ActiveBackground = customUrl
		? { id: "custom", name: "Your own", src: customUrl }
		: { ...picked, src: fullUrl(picked) }

	/** A collection id. Clearing your own image is what makes it take effect. */
	const setWallpaper = (id: string) =>
		Promise.all([setChoice(id), setCustomUrl(null)])

	/** The collection's next wallpaper, round to the first after the last. */
	const nextWallpaper = () => {
		const i = COLLECTION.findIndex((w) => w.id === active.id)
		return setWallpaper(COLLECTION[(i + 1) % COLLECTION.length].id)
	}

	return {
		active,
		setWallpaper,
		nextWallpaper,
		setCustomBackground: setCustomUrl,
		loaded,
	}
}
