"use client"

import {useRef, useState} from "react"
import Image from "next/image"
import {XMarkIcon} from "@heroicons/react/20/solid"
import Wysiwyg from "@components/elements/wysiwyg"
import Button from "@components/elements/button"
import {H2} from "@components/elements/headers"
import {CanvasImage, getCanvasImageUrl, isExternalImage} from "@lib/canvas/canvas-props"
import {getIdFromText} from "@lib/utils/text-tools"

type Props = {
  heading?: string
  description?: string
  images?: CanvasImage[]
  link?: string
  linkText?: string
}

/**
 * Drupal Canvas Gallery component, matching the Gallery paragraph.
 *
 * The paragraph opens each image in a modal route keyed on the paragraph and media ids. Canvas
 * components have neither, so this opens the image in a dialog instead.
 */
const CanvasGallery = ({heading, description, images = [], link, linkText}: Props) => {
  const dialog = useRef<HTMLDialogElement>(null)
  const [selected, setSelected] = useState<number>()
  const id = heading ? getIdFromText(heading) : undefined
  const Wrapper = heading ? "article" : "div"

  const galleryImages = images
    .map(image => ({url: getCanvasImageUrl(image), alt: image?.alt || ""}))
    .filter((image): image is {url: string; alt: string} => !!image.url)
  const selectedImage = selected === undefined ? undefined : galleryImages[selected]

  const open = (index: number) => {
    setSelected(index)
    dialog.current?.showModal()
  }

  return (
    <Wrapper className="@container centered mb-40 flex flex-col gap-20 xl:max-w-1200" aria-labelledby={id}>
      {heading && (
        <H2 id={id} className="text-center">
          {heading}
        </H2>
      )}

      <Wysiwyg html={description} />

      {!!galleryImages.length && (
        <ul className="list-unstyled grid gap-40 @5xl:grid-cols-2 @9xl:grid-cols-3">
          {galleryImages.map((image, i) => (
            <li key={`${image.url}-${i}`} className="m-0">
              <button type="button" className="relative block aspect-4/3 w-full cursor-zoom-in" onClick={() => open(i)}>
                <Image
                  className="object-cover"
                  src={image.url}
                  alt={image.alt}
                  fill
                  sizes="(max-width: 768px) 100vw, 500px"
                  unoptimized={isExternalImage(image.url)}
                />
                <span className="sr-only">Opens a dialog of this image.</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {link && (
        <div>
          <Button href={link}>{linkText || link}</Button>
        </div>
      )}

      <dialog
        ref={dialog}
        className="m-auto max-h-[90vh] w-[90vw] max-w-1500 bg-transparent backdrop:bg-black-true/80"
        onClose={() => setSelected(undefined)}
        onClick={e => e.target === dialog.current && dialog.current?.close()}
      >
        {selectedImage && (
          <div className="relative flex flex-col items-end gap-10">
            <button
              type="button"
              className="text-white hocus:underline"
              onClick={() => dialog.current?.close()}
              autoFocus
            >
              <XMarkIcon width={30} />
              <span className="sr-only">Close</span>
            </button>
            <div className="relative aspect-4/3 max-h-[80vh] w-full">
              <Image
                className="object-contain"
                src={selectedImage.url}
                alt={selectedImage.alt}
                fill
                sizes="90vw"
                unoptimized={isExternalImage(selectedImage.url)}
              />
            </div>
          </div>
        )}
      </dialog>
    </Wrapper>
  )
}

export default CanvasGallery
