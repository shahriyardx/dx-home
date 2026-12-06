import { Controller, type UseFormReturn } from "react-hook-form"
import type { BookmarkType } from "@/features/bookmarks/schema"
import { TextField } from "@/shared/ui/text-field"

/**
 * The dialog's Save/Add button sits in the footer, outside this form, and
 * points back at it with `form={id}`. That link is what makes Enter submit:
 * a browser only submits on Enter when the form has a submit button.
 */
const BookmarkForm = ({
	id,
	form,
	handleSubmit,
}: {
	id: string
	form: UseFormReturn<BookmarkType>
	handleSubmit: (values: BookmarkType) => void
}) => {
	return (
		<form
			id={id}
			onSubmit={form.handleSubmit(handleSubmit)}
			className="flex flex-col gap-4"
		>
			<Controller
				name="label"
				control={form.control}
				render={({ field, fieldState }) => (
					<TextField
						{...field}
						label="Name"
						placeholder="Example"
						error={fieldState.error?.message}
					/>
				)}
			/>
			<Controller
				name="url"
				control={form.control}
				render={({ field, fieldState }) => (
					<TextField
						{...field}
						label="URL"
						placeholder="https://example.com"
						error={fieldState.error?.message}
					/>
				)}
			/>
		</form>
	)
}

export default BookmarkForm
