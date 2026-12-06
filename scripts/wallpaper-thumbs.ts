import { mkdirSync, readdirSync } from "node:fs"
import { extname, join, parse } from "node:path"
import sharp from "sharp"

/**
 * wallpapers/<id>.(png|jpg) → wallpapers/thumbs/<id>.jpg, for the side panel
 * tiles, so showing the collection never downloads every full photo.
 * wallpapers/ is not bundled: jsDelivr serves it from GitHub (see
 * features/backgrounds/collection.ts). Run after adding a photo, then add it
 * to COLLECTION. Never rename or delete a published file: installed versions
 * still point at it.
 */
const dir = join(import.meta.dirname, "../wallpapers")
mkdirSync(join(dir, "thumbs"), { recursive: true })

for (const file of readdirSync(dir)) {
	if (![".png", ".jpg", ".jpeg"].includes(extname(file).toLowerCase())) continue
	const { name } = parse(file)
	await sharp(join(dir, file))
		.resize({ width: 800 })
		.jpeg({ quality: 72, mozjpeg: true })
		.toFile(join(dir, "thumbs", `${name}.jpg`))
	console.log(`  ${name}`)
}
