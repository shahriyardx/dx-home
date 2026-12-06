import { PlusIcon } from "lucide-react"
import { useState } from "react"
import { BookmarkDialog } from "@/features/bookmarks/components/bookmark-dialog"
import { useBookmarks } from "@/features/bookmarks/use-bookmarks"
import { cn } from "@/shared/lib/utils"
import { useDragSort } from "../use-drag-sort"
import { FolderTile } from "./folder-tile"
import { FolderView } from "./folder-view"
import SingleBookmark, { tileClass } from "./single-bookmark"

/**
 * The bookmark row. Drag to reorder; rest a bookmark on the middle of
 * another to make a folder, or on a folder to put it in.
 */
const Bookmarks = () => {
	const { items, saveRow, createFolder, addToFolder, ungroup } = useBookmarks()
	const [openId, setOpenId] = useState<number>()
	const [editName, setEditName] = useState(false)

	const sort = useDragSort({
		items,
		keyOf: (item) => item.key,
		onReorder: saveRow,
		// Folders move but do not nest.
		canCombine: (dragged) => dragged.kind === "bookmark",
		onCombine: async (dragged, target, row) => {
			if (dragged.kind !== "bookmark") return
			if (target.kind === "folder")
				return addToFolder(row, dragged.bookmark.id, target.folder.id)
			// A new folder opens straight away with its name ready to type.
			const id = await createFolder(
				row,
				dragged.bookmark.id,
				target.bookmark.id,
			)
			setEditName(true)
			setOpenId(id)
		},
	})

	const open = items.find(
		(item) => item.kind === "folder" && item.folder.id === openId,
	)

	const openFolder = (id: number, rename = false) => {
		setEditName(rename)
		setOpenId(id)
	}

	return (
		<>
			<div
				ref={sort.container}
				className="relative flex flex-wrap items-start gap-4"
			>
				{sort.shown.map((item) => (
					<div
						key={item.key}
						{...sort.bind(item.key)}
						className={cn(
							"relative select-none",
							sort.dragKey === item.key &&
								"cursor-grabbing [&_a,&_button]:shadow-[0_12px_28px_rgba(0,0,0,.45)]",
						)}
					>
						{item.kind === "bookmark" ? (
							<SingleBookmark
								bookmark={item.bookmark}
								merging={sort.combineKey === item.key}
							/>
						) : (
							<FolderTile
								folder={item.folder}
								items={item.items}
								merging={sort.combineKey === item.key}
								onOpen={() => openFolder(item.folder.id)}
								onRename={() => openFolder(item.folder.id, true)}
								onUngroup={() => ungroup(item.folder.id)}
							/>
						)}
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
			<FolderView
				folder={open?.kind === "folder" ? open.folder : undefined}
				items={open?.kind === "folder" ? open.items : []}
				open={!!open}
				editName={editName}
				onClose={() => setOpenId(undefined)}
			/>
		</>
	)
}

export default Bookmarks
