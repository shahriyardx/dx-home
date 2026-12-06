import { zodResolver } from "@hookform/resolvers/zod"
import { useId, useState } from "react"
import { useForm } from "react-hook-form"
import { bookmarkSchema, type BookmarkType } from "@/features/bookmarks/schema"
import { useBookmarks } from "@/features/bookmarks/use-bookmarks"
import { Favicon } from "@/shared/components/favicon"
import { cn } from "@/shared/lib/utils"
import type { Bookmark } from "@/shared/storage/db"
import { Button } from "@/shared/ui/button"
import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuItem,
	ContextMenuTrigger,
} from "@/shared/ui/context-menu"
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogFooter,
} from "@/shared/ui/dialog"
import BookmarkForm from "./bookmark-form"

export const tileClass =
	"pressable grid size-14 place-items-center rounded-[1.25rem] bg-surface hover:bg-surface-hover"

const SingleBookmark = ({
	bookmark,
	merging = false,
	large = false,
}: {
	bookmark: Bookmark
	/** Another bookmark is resting on this one; dropping makes a folder. */
	merging?: boolean
	/** Inside an open folder, where tiles are shown bigger. */
	large?: boolean
}) => {
	const [open, setOpen] = useState(false)
	const formId = useId()
	const { deleteBookmark, updateBookmark } = useBookmarks()

	const form = useForm({
		resolver: zodResolver(bookmarkSchema),
		defaultValues: bookmark,
	})

	const handleSubmit = async (values: BookmarkType) => {
		await updateBookmark(bookmark.id, values)
		// Keep the saved values: resetting to blank emptied the next edit.
		form.reset(values)
		setOpen(false)
	}

	return (
		<>
			<ContextMenu>
				<ContextMenuTrigger className="flex flex-col items-center gap-2">
					{/* Not natively draggable: the row runs its own pointer drag. */}
					<a
						href={bookmark.url}
						title={bookmark.label}
						draggable={false}
						className={cn(
							tileClass,
							large && "size-20 rounded-[1.75rem]",
							merging && "scale-[1.15] bg-tonal hover:bg-tonal",
						)}
					>
						<Favicon
							url={bookmark.url}
							size={large ? 32 : 24}
							className={large ? "size-8" : "size-6"}
						/>
					</a>
					{/* Sits on bare wallpaper, so it carries its own shadow. */}
					<span
						className={cn(
							"on-wallpaper truncate font-semibold text-white",
							large ? "max-w-24 text-sm" : "max-w-16 text-xs",
						)}
					>
						{bookmark.label}
					</span>
				</ContextMenuTrigger>
				<ContextMenuContent>
					<ContextMenuItem onClick={() => setOpen(true)}>Edit</ContextMenuItem>
					<ContextMenuItem danger onClick={() => deleteBookmark(bookmark.id)}>
						Delete
					</ContextMenuItem>
				</ContextMenuContent>
			</ContextMenu>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent title="Edit bookmark">
					<BookmarkForm id={formId} form={form} handleSubmit={handleSubmit} />
					<DialogFooter>
						<DialogClose render={<Button variant="ghost" />}>
							Cancel
						</DialogClose>
						<Button variant="primary" type="submit" form={formId}>
							Save
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	)
}

export default SingleBookmark
