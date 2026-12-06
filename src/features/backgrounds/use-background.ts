import { defineStorageItem, useStorageItem } from "@/shared/storage"
import { isSafeImageUrl } from "@/shared/lib/utils"
import { COLLECTION, dailyPhotoUrl, fullUrl } from "./collection"
import type { Seed } from "./seed"

export interface ActiveBackground {
	id: string
	name: string
	/** A collection or daily photo URL (see image-cache.ts), or the user's own image. */
	src: string
	/** Collection photos carry one. Others are sampled at runtime (use-seed.ts). */
	seed?: Seed
	credit?: string
}

export const DAILY = "daily"

/**
 * DAILY (a random photo from the internet each day, see dailyPhotoUrl) or a
 * collection id. An id that is not in the collection — gone, or never set —
 * reads as DAILY, so a new install starts on the wallpaper of the day.
 */
export const backgroundChoice = defineStorageItem<string>(
	"local",
	"dx-background",
	DAILY,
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

	const picked = COLLECTION.find((w) => w.id === choice)

	const active: ActiveBackground = customUrl
		? { id: "custom", name: "Your own", src: customUrl }
		: picked
			? { ...picked, src: fullUrl(picked) }
			: { id: DAILY, name: "Photo of the day", src: dailyPhotoUrl() }

	/** A collection id or DAILY. Clearing your own image is what makes it take effect. */
	const setWallpaper = (id: string) =>
		Promise.all([setChoice(id), setCustomUrl(null)])

	return {
		active,
		daily: !customUrl && !picked,
		setWallpaper,
		setCustomBackground: setCustomUrl,
		loaded,
	}
}
