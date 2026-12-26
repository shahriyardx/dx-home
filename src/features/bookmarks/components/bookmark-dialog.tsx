import { zodResolver } from "@hookform/resolvers/zod"
import { type ReactElement, useEffect, useId, useState } from "react"
import { useForm } from "react-hook-form"
import { bookmarkSchema, type BookmarkType } from "@/features/bookmarks/schema"
import { useBookmarks } from "@/features/bookmarks/use-bookmarks"
import { Button } from "@/shared/ui/button"
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogFooter,
	DialogTrigger,
} from "@/shared/ui/dialog"
import BookmarkForm from "./bookmark-form"

const EMPTY = { label: "", url: "https://" }

const ADD = "dx-add-bookmark"
/** Opens the Add bookmark dialog from anywhere on the page. */
export const requestAddBookmark = () => window.dispatchEvent(new Event(ADD))

/** `children` becomes the trigger, so it must be a single element. */
export function BookmarkDialog({ children }: { children: ReactElement }) {
	const [open, setOpen] = useState(false)
	const formId = useId()
	const { addBookmark } = useBookmarks()

	useEffect(() => {
		const show = () => setOpen(true)
		window.addEventListener(ADD, show)
		return () => window.removeEventListener(ADD, show)
	}, [])

	const form = useForm<BookmarkType>({
		resolver: zodResolver(bookmarkSchema),
		defaultValues: EMPTY,
	})

	const handleSubmit = async (values: BookmarkType) => {
		await addBookmark(values)
		form.reset(EMPTY)
		setOpen(false)
	}

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger render={children} />
			<DialogContent title="Add bookmark">
				<BookmarkForm id={formId} form={form} handleSubmit={handleSubmit} />
				<DialogFooter>
					<DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
					<Button variant="primary" type="submit" form={formId}>
						Add
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}
