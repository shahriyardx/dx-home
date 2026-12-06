import { Terminal } from "lucide-react"
import { SectionHeader } from "@/shared/components/section-header"
import { useDevServers } from "../use-dev-servers"

export function DevServers() {
	const { servers, granted } = useDevServers()

	// Renders only when there is something to show. Not while permission is
	// still being checked, not without access, and not when nothing is running.
	//
	// Nothing here ever asks for the localhost permission: a prompt here would
	// greet the user on every new tab. Granting happens in settings, where the
	// toggle is a deliberate act.
	//
	// No rescan button: the list polls every few seconds on its own.
	if (!granted || servers.length === 0) return null

	return (
		<div>
			<SectionHeader icon={Terminal}>Dev servers</SectionHeader>

			<div className="flex flex-wrap items-center gap-2">
				{servers.map((server) => (
					<a
						key={server.port}
						href={server.url}
						target="_blank"
						rel="noreferrer"
						title={server.url}
						className="pressable flex items-center gap-2.5 rounded-[1.25rem] bg-surface py-1.5 pr-4 pl-1.5 hover:bg-surface-hover"
					>
						{/* The port is what you know a dev server by, so it is the icon. */}
						<span className="grid h-9 min-w-13 place-items-center rounded-[0.875rem] bg-tonal px-2.5 text-sm font-extrabold tracking-tight text-on-tonal tabular-nums">
							{server.port}
						</span>
						<span className="min-w-0">
							<span className="block max-w-[22ch] truncate text-[13px] font-semibold text-fg">
								{/* The port already shows; without a page title, just say where. */}
								{server.label === `localhost:${server.port}`
									? "localhost"
									: server.label}
							</span>
							<span className="flex items-center gap-1.5 text-xs text-muted">
								<span className="size-1.5 rounded-[0.1875rem] bg-[oklch(0.8_0.17_150)]" />
								Running
							</span>
						</span>
					</a>
				))}
			</div>
		</div>
	)
}
