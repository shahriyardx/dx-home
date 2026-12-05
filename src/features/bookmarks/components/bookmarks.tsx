import { PlusIcon } from "lucide-react"
import { useState } from "react"
import { BookmarkDialog } from "@/features/bookmarks/components/bookmark-dialog"
import { move } from "@/features/bookmarks/order"
import { useBookmarks } from "@/features/bookmarks/use-bookmarks"
import type { Bookmark } from "@/shared/storage/db"
import { cn } from "@/shared/lib/utils"
import SingleBookmark, { tileClass } from "./single-bookmark"

/**
 * Drag a tile onto another to move it there. Native drag and drop: the tile
 * is a link, which the browser already lets you drag. While dragging, the
 * row is a live preview; it is saved on drop and thrown away on Esc.
 */
const Bookmarks = () => {
	const { bookmarks, reorder } = useBookmarks()
	const [dragId, setDragId] = useState<number>()
	const [preview, setPreview] = useState<Bookmark[]>()

	const shown = preview ?? bookmarks

	const end = () => {
		setDragId(undefined)
		setPreview(undefined)
	}

	return (
		<div
			className="flex flex-wrap items-start gap-4"
			onDragOver={(e) => {
				if (dragId === undefined) return
				// Allows the drop, and stops the browser opening the dragged link.
				e.preventDefault()
				e.dataTransfer.dropEffect = "move"
			}}
			onDrop={(e) => {
				if (dragId === undefined) return
				e.preventDefault()
				if (preview) void reorder(preview)
				end()
			}}
		>
			{shown.map((bookmark) => (
				<div
					key={bookmark.id}
					onDragStart={(e) => {
						e.dataTransfer.effectAllowed = "move"
						setDragId(bookmark.id)
						setPreview(bookmarks)
					}}
					onDragEnter={() => {
						if (dragId === undefined || dragId === bookmark.id) return
						setPreview((list) => move(list ?? bookmarks, dragId, bookmark.id))
					}}
					onDragEnd={end}
					className={cn(
						"transition-opacity duration-200",
						dragId === bookmark.id && "opacity-40",
					)}
				>
					<SingleBookmark bookmark={bookmark} />
				</div>
			))}
			<div className="flex flex-col items-center gap-2">
				<BookmarkDialog>
					<button type="button" title="Add bookmark" className={tileClass}>
						<PlusIcon className="size-5 text-muted" />
					</button>
				</BookmarkDialog>
				{/* Keeps this tile's baseline level with the labelled ones. */}
				<span aria-hidden className="text-xs text-transparent select-none">
					add
				</span>
			</div>
		</div>
	)
}

export default Bookmarks
