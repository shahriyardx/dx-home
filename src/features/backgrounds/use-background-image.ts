import { useEffect, useRef, useState } from "react"
import { dailyPhotoUrl, isCachedUrl } from "./collection"
import { cachedImage, download, keepOnly } from "./image-cache"
import { useBackground } from "./use-background"

/**
 * The image to paint on the new tab. A collection or daily photo comes from
 * the cache, downloaded on first use; your own image is used as it is. Until it is
 * ready — or if it cannot load, offline on first use — this is undefined and
 * the page shows its plain themed colour. A new pick replaces the old image
 * only once it is ready, so switching never flashes blank.
 */
export function useBackgroundImage() {
	const { active, daily, loaded } = useBackground()
	const [image, setImage] = useState<string>()
	const shown = useRef<string>(undefined)
	const src = loaded ? active.src : undefined

	useEffect(() => {
		if (!src) return
		if (!isCachedUrl(src)) {
			setImage(src)
			return
		}
		let live = true
		cachedImage(src).then(
			(url) => {
				if (!live) return URL.revokeObjectURL(url)
				if (shown.current) URL.revokeObjectURL(shown.current)
				shown.current = url
				setImage(url)
			},
			() => {},
		)
		return () => {
			live = false
		}
	}, [src])

	// Once it shows: drop photos no longer used, and fetch tomorrow's daily
	// photo so the first tab after midnight opens on it straight away.
	useEffect(() => {
		if (!image || !src) return
		const tomorrow = new Date()
		tomorrow.setDate(tomorrow.getDate() + 1)
		const next = daily ? dailyPhotoUrl(tomorrow) : undefined
		const id = setTimeout(() => {
			void keepOnly(next ? [src, next] : [src])
				.then(() => (next ? download(next) : undefined))
				.catch(() => {})
		}, 2000)
		return () => clearTimeout(id)
	}, [image, src, daily])

	return image
}
