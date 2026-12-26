import { ContextMenu as BaseMenu } from "@base-ui/react/context-menu"
import {
	BookmarkPlus,
	Image,
	Shuffle,
	SlidersHorizontal,
	SquareCheck,
} from "lucide-react"
import { type ComponentProps, useRef } from "react"
import { useBackground } from "@/features/backgrounds"
import { requestAddBookmark } from "@/features/bookmarks"
import { useNewtabSettings } from "@/features/settings"
import { requestCompose } from "@/features/tasks"
import { rightPanelSection } from "@/entrypoints/newtab/right-panel-context"
import { openSidePanel } from "@/shared/lib/side-panel"
import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuItem,
	ContextMenuSeparator,
} from "@/shared/ui/context-menu"

/** Where the browser's own menu is the useful one: typing, and selected text to copy. */
const wantsBrowserMenu = (e: React.MouseEvent) =>
	e.shiftKey ||
	!!window.getSelection()?.toString() ||
	(e.target instanceof HTMLElement &&
		(e.target.isContentEditable ||
			!!e.target.closest("input, textarea, select")))

/**
 * Right-click anywhere on the new tab for quick actions, in place of Chrome's
 * menu. Bookmarks and recent tabs keep their own menus (theirs stop the event
 * first). Shift + right-click, text fields and selected text get the browser's
 * menu: stopping the event in the capture phase keeps it from this trigger
 * and from Base UI's document listener that would block it.
 */
export function PageMenu({
	tasks,
	...props
}: ComponentProps<"div"> & {
	/** The tasks panel is on screen, so Add task has somewhere to go. */
	tasks: boolean
}) {
	const { nextWallpaper } = useBackground()
	const { settings } = useNewtabSettings()
	// Run once the menu has finished closing. While it is open it holds focus,
	// so a box focused from inside a click would lose it again.
	const afterClose = useRef<() => void>(undefined)

	return (
		<ContextMenu
			onOpenChangeComplete={(open) => {
				if (open) return
				afterClose.current?.()
				afterClose.current = undefined
			}}
		>
			<BaseMenu.Trigger
				{...props}
				onContextMenuCapture={(e) => {
					if (wantsBrowserMenu(e)) e.stopPropagation()
				}}
			/>
			{/* The trigger is the whole page; there is nothing to give focus back to. */}
			<ContextMenuContent finalFocus={false}>
				<ContextMenuItem onClick={() => openSidePanel("backgrounds")}>
					<Image />
					Change wallpaper
				</ContextMenuItem>
				<ContextMenuItem onClick={() => void nextWallpaper()}>
					<Shuffle />
					Next wallpaper
				</ContextMenuItem>
				{(settings.showBookmarks || tasks) && <ContextMenuSeparator />}
				{settings.showBookmarks && (
					<ContextMenuItem onClick={requestAddBookmark}>
						<BookmarkPlus />
						Add bookmark
					</ContextMenuItem>
				)}
				{tasks && (
					<ContextMenuItem
						onClick={() => {
							// From the calendar, switch to the list; it opens the box on mount.
							void rightPanelSection.set("tasks")
							afterClose.current = requestCompose
						}}
					>
						<SquareCheck />
						Add task
					</ContextMenuItem>
				)}
				<ContextMenuSeparator />
				<ContextMenuItem onClick={() => openSidePanel("settings")}>
					<SlidersHorizontal />
					Settings
				</ContextMenuItem>
				<p className="px-3 pt-1.5 pb-1 text-[11px] text-muted">
					Shift + right-click for the browser menu
				</p>
			</ContextMenuContent>
		</ContextMenu>
	)
}
