/**
 * Collection photos are downloaded once and kept in the Cache API. The HTTP
 * cache would also work until the browser evicts it, and then a new tab would
 * open on a blank page while the photo downloads again.
 */
const CACHE = "dx-wallpapers"

/** Downloads a photo if it is not kept yet. Rejects when offline or on a bad status. */
export async function download(url: string) {
	const cache = await caches.open(CACHE)
	if (!(await cache.match(url))) await cache.add(url)
}

/** The kept photo as an object URL, downloading it first if needed. */
export async function cachedImage(url: string) {
	const cache = await caches.open(CACHE)
	let res = await cache.match(url)
	if (!res) {
		await cache.add(url)
		res = await cache.match(url)
	}
	if (!res) throw new Error(`Not cached: ${url}`)
	return URL.createObjectURL(await res.blob())
}

/** Deletes every kept photo except these. A photo is 0.1–2MB; a year of daily ones adds up. */
export async function keepOnly(urls: string[]) {
	const cache = await caches.open(CACHE)
	for (const req of await cache.keys())
		if (!urls.includes(req.url)) await cache.delete(req)
}
