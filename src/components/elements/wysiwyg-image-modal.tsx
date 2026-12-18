"use client"

import {HtmlHTMLAttributes, MouseEvent, useId, useRef, useState} from "react"
import {XMarkIcon} from "@heroicons/react/24/solid"
import {useScrollLock} from "usehooks-ts"
import cn from "@lib/utils/className"

type Props = HtmlHTMLAttributes<HTMLButtonElement> & {
  /**
   * Url of the large image shown in the dialog.
   */
  href: string
  /**
   * Alt text for the large image.
   */
  alt?: string
}

/**
 * Editor images placed with a "modal" view mode. Drupal wraps the thumbnail in a Colorbox link to a
 * larger derivative; Colorbox doesn't run here, so this opens that derivative in a native dialog.
 *
 * The thumbnail is passed in as children so it stays server rendered.
 */
const WysiwygImageModal = ({href, alt, children, className, ...props}: Props) => {
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const {lock, unlock} = useScrollLock({autoLock: false})
  const dialogId = useId()

  const openDialog = () => {
    setOpen(true)
    lock()
    dialog.current?.showModal()
  }

  // Fired for the close button, the Escape key, and a backdrop click alike.
  const onClose = () => {
    setOpen(false)
    unlock()
  }

  // A click on the backdrop targets the dialog itself, not its contents.
  const onDialogClick = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialog.current) dialog.current.close()
  }

  return (
    <>
      <button
        {...props}
        type="button"
        onClick={openDialog}
        aria-haspopup="dialog"
        aria-controls={dialogId}
        className={cn("block w-fit cursor-zoom-in", className)}
      >
        {children}
        <span className="sr-only">Open a larger version of this image</span>
      </button>

      <dialog
        id={dialogId}
        ref={dialog}
        onClose={onClose}
        onClick={onDialogClick}
        aria-label={alt || "Larger image"}
        className="m-auto! overflow-visible bg-transparent p-0 backdrop:bg-black-true/90"
      >
        {/* Render the large derivative only once opened, so it isn't downloaded with the page. */}
        {open && (
          // eslint-disable-next-line @next/next/no-img-element -- itok derivative, see WysiwygImage
          <img src={href} alt={alt || ""} className="max-h-[85vh] max-w-[90vw] object-contain" />
        )}

        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="fixed top-20 right-20 flex items-center gap-10 rounded-full bg-black-true/40 p-10 text-white hocus:underline"
        >
          Close
          <XMarkIcon width={25} aria-hidden />
        </button>
      </dialog>
    </>
  )
}

export default WysiwygImageModal
