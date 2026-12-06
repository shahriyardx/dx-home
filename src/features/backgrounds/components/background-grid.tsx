import { Check, ImagePlus, LoaderCircle } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { cn, cssUrl } from "@/shared/lib/utils"
import {
	COLLECTION,
	dailyPhotographer,
	dailyPhotoUrl,
	fullUrl,
	thumbUrl,
} from "../collection"
import { download } from "../image-cache"
import { DAILY, useBackground } from "../use-background"

/**
 * Today's photo from the internet, then the collection. Picking either is one
 * tap; tiles show small thumbnails and the full photo downloads only when
 * picked.
 */
export function BackgroundGrid() {
	const { active, daily, setWallpaper, setCustomBackground } = useBackground()
	const [pending, setPending] = useState<string>()
	const [error, setError] = useState<string>()
	const [photographer, setPhotographer] = useState<string>()

	useEffect(() => {
		let live = true
		dailyPhotographer()
			.then((name) => live && setPhotographer(name))
			.catch(() => {})
		return () => {
			live = false
		}
	}, [])

	/** Downloads first, so the new tab never sits blank while the photo loads. */
	const pick = async (id: string, url: string) => {
		setPending(id)
		setError(undefined)
		try {
			await download(url)
			await setWallpaper(id)
		} catch {
			setError("Could not download. Try again.")
		} finally {
			setPending(undefined)
		}
	}

	const pickOwn = async (file: File) => {
		setError(undefined)
		try {
			await setCustomBackground(await shrink(file))
		} catch {
			setError("Could not use that image.")
		}
	}

	return (
		<div className="flex flex-col gap-2">
			<Tile
				name="Photo of the day"
				thumb={dailyPhotoUrl(new Date(), 800, 450)}
				credit={photographer && `${photographer} · Unsplash`}
				today
				on={daily}
				loading={pending === DAILY}
				onClick={() => pick(DAILY, dailyPhotoUrl())}
			/>
			{error && (
				<p role="alert" className="px-1 text-sm font-semibold text-danger">
					{error}
				</p>
			)}

			<h3 className="mt-3 px-1 text-[13px] font-semibold text-muted">
				Collection
			</h3>
			<div className="grid grid-cols-2 gap-2">
				{COLLECTION.map((wallpaper) => (
					<Tile
						key={wallpaper.id}
						name={wallpaper.name}
						thumb={thumbUrl(wallpaper)}
						on={!daily && active.id === wallpaper.id}
						loading={pending === wallpaper.id}
						onClick={() => pick(wallpaper.id, fullUrl(wallpaper))}
					/>
				))}
				<OwnTile
					src={active.id === "custom" ? active.src : undefined}
					onPick={pickOwn}
				/>
			</div>
		</div>
	)
}

function Tile({
	name,
	thumb,
	credit,
	today,
	on,
	loading,
	onClick,
}: {
	name: string
	thumb: string
	credit?: string
	today?: boolean
	on: boolean
	loading: boolean
	onClick: () => void
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			disabled={loading}
			title={name}
			// The selected one tightens its corners: shape, not an outline,
			// says which is active.
			className={cn(
				"pressable relative aspect-video overflow-hidden bg-field bg-cover bg-center text-left text-white",
				on ? "rounded-press" : today ? "rounded-surface" : "rounded-[1.25rem]",
			)}
			style={{ backgroundImage: cssUrl(thumb) }}
		>
			{today && (
				<span className="absolute top-2.5 left-2.5 rounded-[0.625rem] bg-black/45 px-2 py-1 text-xs font-bold backdrop-blur-sm">
					Today
				</span>
			)}
			{on && <Selected />}
			{loading && (
				<span className="absolute inset-0 grid place-items-center bg-black/40">
					<LoaderCircle className="size-6 animate-spin" />
				</span>
			)}
			<span
				className={cn(
					"absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent",
					today ? "px-3.5 pt-8 pb-3" : "px-2.5 pt-4 pb-2",
				)}
			>
				<span
					className={cn(
						"block font-semibold",
						today ? "text-[15px] font-bold" : "text-xs",
					)}
				>
					{name}
				</span>
				{credit && (
					<span className="block text-xs text-white/75">{credit}</span>
				)}
			</span>
		</button>
	)
}

function OwnTile({
	src,
	onPick,
}: {
	src?: string
	onPick: (file: File) => void
}) {
	const input = useRef<HTMLInputElement>(null)
	return (
		<>
			<button
				type="button"
				onClick={() => input.current?.click()}
				title="Use your own image"
				className={cn(
					"pressable relative grid aspect-video place-items-center overflow-hidden bg-field bg-cover bg-center",
					src ? "rounded-press" : "rounded-[1.25rem]",
				)}
				style={src ? { backgroundImage: cssUrl(src) } : undefined}
			>
				{src ? (
					<>
						<Selected />
						<span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-2.5 pt-4 pb-2 text-left text-xs font-semibold text-white">
							Your own
						</span>
					</>
				) : (
					<span className="flex flex-col items-center gap-1.5 text-xs font-semibold text-muted">
						<ImagePlus className="size-5" />
						Your own
					</span>
				)}
			</button>
			{/* Outside the button: a click on it would bubble back to the button. */}
			<input
				ref={input}
				type="file"
				accept="image/*"
				hidden
				onChange={(e) => {
					const file = e.target.files?.[0]
					e.target.value = ""
					if (file) onPick(file)
				}}
			/>
		</>
	)
}

const Selected = () => (
	<span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-primary text-on-primary">
		<Check className="size-3.5" />
	</span>
)

/**
 * Scales a big photo down to 2560px wide as JPEG. storage.local holds 10MB in
 * all, and a data URL is a third bigger than the file it encodes.
 */
async function shrink(file: File) {
	const bitmap = await createImageBitmap(file)
	const scale = Math.min(1, 2560 / bitmap.width)
	const canvas = document.createElement("canvas")
	canvas.width = Math.round(bitmap.width * scale)
	canvas.height = Math.round(bitmap.height * scale)
	canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
	bitmap.close()
	return canvas.toDataURL("image/jpeg", 0.88)
}
