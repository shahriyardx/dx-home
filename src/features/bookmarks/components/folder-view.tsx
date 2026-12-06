import { Dialog as BaseDialog } from "@base-ui/react/dialog"
import { useEffect, useRef, useState } from "react"
import { useBookmarks } from "@/features/bookmarks/use-bookmarks"
import { cn } from "@/shared/lib/utils"
import type { Bookmark, Folder } from "@/shared/storage/db"
import { useDragSort } from "../use-drag-sort"
import SingleBookmark from "./single-bookmark"

type Props = {
	/** Undefined once the folder is gone (its last bookmark moved out). */
	folder: Folder | undefined
	items: Bookmark[]
	open: boolean
	/** Opened to rename (new folder, or Rename in the menu): the name starts selected. */
	editName: boolean
	onClose: () => void
}

/**
 * An open folder, big in the middle with the page blurred behind, like a
 * phone. Drag to reorder inside; drag a bookmark out of the panel to put it
 * back on the row. Click the name to rename.
 */
export function FolderView({ folder, items, open, editName, onClose }: Props) {
	const { renameFolder, saveFolderOrder, moveOut } = useBookmarks()
	const panel = useRef<HTMLDivElement>(null)
	const nameInput = useRef<HTMLInputElement>(null)

	// Keep the last folder on screen while the close animation plays.
	const last = useRef(folder)
	if (folder) last.current = folder
	const shownFolder = folder ?? last.current
	const lastItems = useRef(items)
	if (folder) lastItems.current = items

	const [name, setName] = useState(shownFolder?.name ?? "")
	useEffect(() => setName(folder?.name ?? ""), [folder?.name])

	const sort = useDragSort({
		items: lastItems.current,
		keyOf: (b) => `b${b.id}`,
		onReorder: saveFolderOrder,
		bounds: panel,
		onDropOutside: (b) => moveOut(b.id),
	})

	const commitName = () => {
		const next = name.trim()
		if (!folder) return
		if (next && next !== folder.name) void renameFolder(folder.id, next)
		else setName(folder.name)
	}

	const cols = Math.min(4, Math.max(1, sort.shown.length))

	return (
		<BaseDialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
			<BaseDialog.Portal>
				<BaseDialog.Backdrop className="fixed inset-0 z-50 bg-black/35 backdrop-blur-2xl transition-[opacity,backdrop-filter] duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0" />
				<BaseDialog.Popup
					initialFocus={editName ? nameInput : undefined}
					className="fixed top-1/2 left-1/2 z-50 flex -translate-1/2 flex-col items-center gap-6 outline-none transition-[scale,opacity] duration-300 data-ending-style:scale-90 data-ending-style:opacity-0 data-starting-style:scale-90 data-starting-style:opacity-0"
				>
					<BaseDialog.Title className="sr-only">
						{shownFolder?.name}
					</BaseDialog.Title>
					<input
						ref={nameInput}
						value={name}
						onChange={(e) => setName(e.target.value)}
						onFocus={(e) => e.currentTarget.select()}
						onBlur={commitName}
						onKeyDown={(e) => {
							if (e.key === "Enter") e.currentTarget.blur()
						}}
						aria-label="Folder name"
						spellCheck={false}
						className="min-w-24 rounded-[1rem] bg-transparent px-3 py-1 text-center text-4xl font-bold tracking-tight text-white outline-none transition-colors [field-sizing:content] hover:bg-white/10 focus:bg-white/10"
					/>
					<div ref={panel} className="rounded-[2.5rem] bg-field p-10">
						<div
							ref={sort.container}
							className="relative grid gap-x-9 gap-y-7"
							style={{ gridTemplateColumns: `repeat(${cols}, auto)` }}
						>
							{sort.shown.map((b) => (
								<div
									key={b.id}
									{...sort.bind(`b${b.id}`)}
									className={cn(
										"relative select-none",
										sort.dragKey === `b${b.id}` &&
											"cursor-grabbing [&_a]:shadow-[0_12px_28px_rgba(0,0,0,.45)]",
									)}
								>
									<SingleBookmark bookmark={b} large />
								</div>
							))}
						</div>
					</div>
					<p className="text-sm font-medium text-white/60">
						Drag a bookmark out to remove it
					</p>
				</BaseDialog.Popup>
			</BaseDialog.Portal>
		</BaseDialog.Root>
	)
}
