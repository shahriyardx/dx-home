import { useEffect, useRef, useState } from "react"
import { isCachedUrl } from "./collection"
import { cachedImage, keepOnly } from "./image-cache"
import { useBackground } from "./use-background"

/**
 * The image to paint on the new tab. A collection photo comes from
 * the cache, downloaded on first use; your own image is used as it is. Until it is
 * ready — or if it cannot load, offline on first use — this is undefined and
 * the page shows its plain themed colour. A new pick replaces the old image
 * only once it is ready, so switching never flashes blank.
 */
export function useBackgroundImage() {
	const { active, loaded } = useBackground()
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

	// Once it shows, drop the photos no longer used.
	useEffect(() => {
		if (!image || !src) return
		const id = setTimeout(() => void keepOnly([src]).catch(() => {}), 2000)
		return () => clearTimeout(id)
	}, [image, src])

	return image
}
