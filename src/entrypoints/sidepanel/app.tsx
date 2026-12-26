import { BookmarkPlus, Image, Settings } from "lucide-react"
import { BackgroundGrid, useSeed } from "@/features/backgrounds"
import { ReadingListView } from "@/features/reading-list"
import { SettingsView } from "@/features/settings"
import { type SidePanelTab, sidePanelTab } from "@/shared/lib/side-panel"
import { useStorageItem } from "@/shared/storage"
import { SegmentedTabs } from "@/shared/ui/tabs"

const TABS = [
	{ value: "backgrounds", label: "Wallpaper", icon: <Image /> },
	{ value: "saved", label: "Saved", icon: <BookmarkPlus /> },
	{ value: "settings", label: "Settings", icon: <Settings /> },
] satisfies { value: SidePanelTab; label: string; icon: React.ReactNode }[]

const App = () => {
	// Stored, so the new tab's right-click menu can open the panel on a tab.
	const { value: tab, setValue: setTab } = useStorageItem(sidePanelTab)
	useSeed()

	return (
		<div className="min-h-screen bg-surface p-3 text-fg">
			<SegmentedTabs
				value={tab}
				onChange={setTab}
				items={TABS}
				className="mb-4 w-full [&>button]:flex-1 [&>button]:justify-center"
			/>
			<div key={tab} className="fade-in">
				{tab === "backgrounds" && <BackgroundGrid />}
				{tab === "saved" && <ReadingListView />}
				{tab === "settings" && <SettingsView />}
			</div>
		</div>
	)
}

export default App
