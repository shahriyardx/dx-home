import z from "zod"
import { REPEAT_VALUES } from "./lib/repeat"

export const taskSchema = z.object({
	title: z.string().min(1, "title is required"),
	description: z.string().optional(),
	deadline: z.date().optional(),
	/** Only means something with a deadline; dropped without one. */
	repeat: z.enum(REPEAT_VALUES).optional(),
})

export type TaskType = z.infer<typeof taskSchema>
