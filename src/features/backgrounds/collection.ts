import type { Seed } from "./seed"

/**
 * The photos are not bundled. They live in the repo's wallpapers/ folder,
 * with thumbnails made by `bun run wallpapers`, and jsDelivr serves them from GitHub: it
 * sends `Access-Control-Allow-Origin: *`, so no host permission is needed.
 * Only this list ships in the extension.
 *
 * Never rename or delete a published file: installed versions still point at it.
 */
const BASE = "https://cdn.jsdelivr.net/gh/shahriyardx/dx-home@main/wallpapers/"

export interface Wallpaper {
	id: string
	/** The full photo in wallpapers/, as it is. Its thumbnail is thumbs/<id>.jpg. */
	file: string
	name: string
	/** Precomputed with seedFromPixels so the theme is right before the photo loads. */
	seed?: Seed
	/** Shown in the corner of the new tab when the licence asks for it. */
	credit?: string
}

/** The photos to pick from in the side panel. */
export const COLLECTION: Wallpaper[] = [
	{
		id: "peaks",
		file: "peaks.png",
		name: "Peaks",
		seed: { hue: 274, chroma: 0.47 },
	},
	{
		id: "tulips",
		file: "tulips.jpg",
		name: "Tulips",
		seed: { hue: 62, chroma: 0.55 },
	},
	{
		id: "ocean",
		file: "ocean.png",
		name: "Ocean",
		seed: { hue: 203, chroma: 0.38 },
	},
	{
		id: "autumn",
		file: "autumn.jpg",
		name: "Autumn",
		seed: { hue: 55, chroma: 0.54 },
	},
	{
		id: "forest",
		file: "forest.png",
		name: "Forest",
		seed: { hue: 269, chroma: 0.42 },
	},
	{
		id: "rose",
		file: "rose.jpg",
		name: "Rose",
		seed: { hue: 24, chroma: 0.54 },
	},
	{
		id: "sunset",
		file: "sunset.png",
		name: "Sunset",
		seed: { hue: 256, chroma: 0.71 },
	},
	{
		id: "aurora",
		file: "aurora.png",
		name: "Aurora",
		seed: { hue: 265, chroma: 0 },
	},
]

export const fullUrl = (w: Wallpaper) => `${BASE}${w.file}`
export const thumbUrl = (w: Wallpaper) => `${BASE}thumbs/${w.id}.jpg`
const PICSUM = "https://picsum.photos/seed/"

/** YYYY-MM-DD by the local calendar (toISOString would give the UTC day). */
const localDate = (d: Date) =>
	`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

/**
 * Wallpaper of the day: a random Unsplash photo from Picsum (CORS `*`, no
 * key, no host permission). The local date is the seed, so the photo stays
 * the same all day, changes at midnight, and is the same at every size.
 */
export const dailyPhotoUrl = (date = new Date(), width = 2560, height = 1440) =>
	`${PICSUM}dx-${localDate(date)}/${width}/${height}`

/**
 * Who took the daily photo. Picsum names the photo it picked in a
 * `Picsum-Id` header; its info has the Unsplash author.
 */
export async function dailyPhotographer(date = new Date()) {
	const res = await fetch(dailyPhotoUrl(date, 800, 450))
	const id = res.headers.get("picsum-id")
	if (!id) return undefined
	const info = await (await fetch(`https://picsum.photos/id/${id}/info`)).json()
	return typeof info?.author === "string" ? (info.author as string) : undefined
}

/** Photos kept in the Cache API (see image-cache.ts). */
export const isCachedUrl = (url: string) =>
	url.startsWith(BASE) || url.startsWith(PICSUM)
