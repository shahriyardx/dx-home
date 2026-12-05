import { format } from "date-fns"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover"
import { cn } from "@/shared/lib/utils"
import { describeWeather } from "../lib"
import type { Hour } from "../weather"
import { useWeather } from "../use-weather"

const toUnit = (celsius: number, fahrenheit: boolean) =>
	Math.round(fahrenheit ? (celsius * 9) / 5 + 32 : celsius)

/**
 * Continues the date line: a square divider, then icon, temperature,
 * condition. With `interactive`, a click opens the next six hours; the clock's
 * focus mode passes false, since the whole overlay is its exit button.
 */
export function Weather({
	fahrenheit,
	hour24 = false,
	interactive = false,
}: {
	fahrenheit: boolean
	hour24?: boolean
	interactive?: boolean
}) {
	const hours = useWeather()
	if (!hours) return null

	const [current] = hours
	const { label, icon: Icon } = describeWeather(current.code, current.isDay)

	const summary = (
		<>
			<Icon className="size-6 shrink-0 text-primary" strokeWidth={2} />
			<span className="tabular-nums">{toUnit(current.temp, fahrenheit)}°</span>
			<span className="text-white/70">{label}</span>
		</>
	)

	return (
		<>
			<span className="size-1.5 shrink-0 rounded-[2px] bg-white/25" />
			{interactive ? (
				<Popover>
					{/* Negative margin keeps the text where it was; the padding is only the hover shape. */}
					<PopoverTrigger
						title="Next hours"
						className="fade-in -mx-2.5 flex shrink-0 items-center gap-2 rounded-[0.75rem] px-2.5 py-0.5 transition-colors hover:bg-white/10 data-popup-open:bg-white/10"
					>
						{summary}
					</PopoverTrigger>
					<PopoverContent className="flex gap-1 p-2.5">
						{hours.map((hour, i) => (
							<HourCell
								key={hour.t}
								hour={hour}
								now={i === 0}
								fahrenheit={fahrenheit}
								hour24={hour24}
							/>
						))}
					</PopoverContent>
				</Popover>
			) : (
				<span className="fade-in flex shrink-0 items-center gap-2">
					{summary}
				</span>
			)}
		</>
	)
}

function HourCell({
	hour,
	now,
	fahrenheit,
	hour24,
}: {
	hour: Hour
	now: boolean
	fahrenheit: boolean
	hour24: boolean
}) {
	const { label, icon: Icon } = describeWeather(hour.code, hour.isDay)
	return (
		<div
			title={label}
			className={cn(
				"flex w-14 flex-col items-center gap-2 rounded-[0.875rem] py-2",
				now && "bg-field",
			)}
		>
			<span className="text-xs font-bold text-muted">
				{now ? "Now" : format(hour.t * 1000, hour24 ? "HH:00" : "h a")}
			</span>
			<Icon className="size-[1.375rem] text-primary" strokeWidth={2} />
			<span className="text-sm font-bold tabular-nums">
				{toUnit(hour.temp, fahrenheit)}°
			</span>
		</div>
	)
}
