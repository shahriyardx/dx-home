import { useCallback, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { saveErrorMessage } from "@/features/tasks/lib/save-error"
import { taskSchema, type TaskType } from "@/features/tasks/schema"
import { Button } from "@/shared/ui/button"
import { TextField } from "@/shared/ui/text-field"
import { DateChip, RepeatChip, TimeChip } from "./deadline-picker"
import { useTasksContext } from "@/features/tasks/tasks-context"

type Props = {
	onSuccess: () => void
	defaultValues?: TaskType
	onSubmit?: (values: TaskType) => Promise<void>
}

const TaskForm = ({ onSuccess, defaultValues, onSubmit }: Props) => {
	const { addTask } = useTasksContext()
	const [error, setError] = useState<string>()

	const form = useForm({
		resolver: zodResolver(taskSchema),
		defaultValues: defaultValues ?? {
			title: "",
			description: "",
			deadline: undefined,
			repeat: undefined,
		},
	})
	const deadline = form.watch("deadline")

	const handleSubmit = useCallback(
		async (values: TaskType) => {
			try {
				if (onSubmit) await onSubmit(values)
				else await addTask(values)
			} catch (err) {
				setError(saveErrorMessage(err))
				return
			}
			setError(undefined)
			form.reset({
				title: "",
				description: "",
				deadline: undefined,
				repeat: undefined,
			})
			onSuccess()
		},
		[addTask, form, onSuccess, onSubmit],
	)

	return (
		<form
			onSubmit={form.handleSubmit(handleSubmit)}
			className="flex flex-col gap-4"
		>
			<Controller
				name="title"
				control={form.control}
				render={({ field, fieldState }) => (
					<TextField
						{...field}
						label="Title"
						placeholder="What needs to be done?"
						error={fieldState.error?.message}
					/>
				)}
			/>

			<Controller
				name="description"
				control={form.control}
				render={({ field }) => (
					<TextField
						{...field}
						multiline
						label="Description"
						placeholder="Optional"
					/>
				)}
			/>

			<Controller
				name="deadline"
				control={form.control}
				render={({ field }) => (
					<div className="flex flex-col gap-1.5">
						<span className="text-[13px] font-semibold text-muted">
							Deadline
						</span>
						<div className="flex gap-1.5">
							<DateChip value={field.value} onChange={field.onChange} />
							{field.value && (
								<TimeChip value={field.value} onChange={field.onChange} />
							)}
							{deadline && (
								<Controller
									name="repeat"
									control={form.control}
									render={({ field: repeat }) => (
										<RepeatChip
											value={repeat.value}
											onChange={repeat.onChange}
										/>
									)}
								/>
							)}
						</div>
					</div>
				)}
			/>

			{error && (
				<p role="alert" className="text-sm font-semibold text-danger">
					{error}
				</p>
			)}

			<div className="flex justify-end pt-1">
				<Button type="submit" variant="primary">
					{defaultValues ? "Save" : "Add task"}
				</Button>
			</div>
		</form>
	)
}

export default TaskForm
