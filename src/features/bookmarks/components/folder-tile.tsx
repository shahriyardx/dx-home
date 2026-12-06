import { Favicon } from "@/shared/components/favicon"
import { cn } from "@/shared/lib/utils"
import type { Bookmark, Folder } from "@/shared/storage/db"
import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuItem,
	ContextMenuTrigger,
} from "@/shared/ui/context-menu"
import { tileClass } from "./single-bookmark"

type Props = {
	folder: Folder
	items: Bookmark[]
	/** A bookmark is resting on it and will go in on drop. */
	merging?: boolean
	onOpen: () => void
	onRename: () => void
	onUngroup: () => void
}

/** A bookmark-sized tile that previews up to four of the icons inside. */
export function FolderTile({
	folder,
	items,
	merging,
	onOpen,
	onRename,
	onUngroup,
}: Props) {
	return (
		<ContextMenu>
			<ContextMenuTrigger className="flex flex-col items-center gap-2">
				<button
					type="button"
					title={folder.name}
					onClick={onOpen}
					className={cn(
						tileClass,
						"pop-in grid-cols-[repeat(2,1rem)] grid-rows-[repeat(2,1rem)] place-content-center gap-1",
						merging && "scale-[1.15] bg-tonal hover:bg-tonal",
					)}
				>
					{items.slice(0, 4).map((b) => (
						<Favicon
							key={b.id}
							url={b.url}
							size={16}
							className="size-4 rounded-[4px]"
						/>
					))}
				</button>
				{/* Sits on bare wallpaper, so it carries its own shadow. */}
				<span className="on-wallpaper max-w-16 truncate text-xs font-semibold text-white">
					{folder.name}
				</span>
			</ContextMenuTrigger>
			<ContextMenuContent>
				<ContextMenuItem onClick={onRename}>Rename</ContextMenuItem>
				<ContextMenuItem onClick={onUngroup}>Ungroup</ContextMenuItem>
			</ContextMenuContent>
		</ContextMenu>
	)
}
