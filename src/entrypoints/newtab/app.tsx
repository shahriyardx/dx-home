import {
	useBackground,
	useBackgroundImage,
	useSeed,
} from "@/features/backgrounds"
import { useNewtabSettings } from "@/features/settings"
import { TasksProvider } from "@/features/tasks"
import { useIsMobile } from "@/shared/hooks/use-is-mobile"
import { cssUrl } from "@/shared/lib/utils"
import { defineStorageItem, useStorageItem } from "@/shared/storage"
import LeftPanel from "@/entrypoints/newtab/components/left-panel"
import { PageMenu } from "@/entrypoints/newtab/components/page-menu"
import RightPanel from "@/entrypoints/newtab/components/right-panel"
import {
	ResizableHandle,
	ResizablePanel,
	ResizablePanelGroup,
} from "@/shared/ui/resizable"
import { useRef } from "react"

// Right panel width in pixels. A percent layout reopens at a different width
// whenever the window size differs from when it was saved (e.g. after the
// panel unmounts below the mobile breakpoint). Older installs stored a
// percent layout object; it fails the check and falls back to the default.
const mainLayout = defineStorageItem<number | undefined, unknown>(
	"local",
	"dx-main-layout",
	undefined,
	{
		deserialize: (value) =>
			typeof value === "number" && Number.isFinite(value) ? value : undefined,
	},
)

/** Tasks are read on both sides now: the list on the right, the next one under the clock. */
const App = () => (
	<TasksProvider>
		<Layout />
	</TasksProvider>
)

const Layout = () => {
	const { active: bg } = useBackground()
	const { settings } = useNewtabSettings()
	const isMobile = useIsMobile()
	useSeed()
	const {
		value: savedWidth,
		setValue: saveWidth,
		loaded,
	} = useStorageItem(mainLayout)
	const rightWidth = useRef(savedWidth)

	const image = useBackgroundImage()
	const bgStyle = image ? { backgroundImage: cssUrl(image) } : undefined
	// Some photo licences ask for a credit; it sits quietly in the corner.
	const credit = bg.credit && (
		<p className="on-wallpaper pointer-events-none fixed bottom-3 left-4 text-[11px] font-medium text-white/70">
			{bg.name} · {bg.credit}
		</p>
	)

	if (isMobile) {
		return (
			<PageMenu
				tasks={false}
				className="min-h-screen bg-cover bg-center"
				style={bgStyle}
			>
				<LeftPanel fullWidth />
				{credit}
			</PageMenu>
		)
	}

	return (
		<PageMenu
			tasks={settings.showRightPanel}
			className="min-h-screen bg-cover bg-center"
			style={bgStyle}
		>
			{/* defaultSize is only read on mount, and chrome.storage reads are
			    async — mounting before it resolves would snap the panels from the
			    default to the saved size. */}
			{loaded && (
				<ResizablePanelGroup
					orientation="horizontal"
					className="min-h-screen"
					onLayoutChanged={() => {
						if (rightWidth.current !== undefined)
							void saveWidth(rightWidth.current)
					}}
				>
					<ResizablePanel>
						<LeftPanel fullWidth={!settings.showRightPanel} />
					</ResizablePanel>

					{settings.showRightPanel && (
						<>
							<ResizableHandle />
							<ResizablePanel
								defaultSize={`${savedWidth ?? 600}px`}
								minSize="500px"
								maxSize="900px"
								groupResizeBehavior="preserve-pixel-size"
								onResize={(size) => {
									rightWidth.current = size.inPixels
								}}
							>
								<RightPanel />
							</ResizablePanel>
						</>
					)}
				</ResizablePanelGroup>
			)}
			{credit}
		</PageMenu>
	)
}

export default App
