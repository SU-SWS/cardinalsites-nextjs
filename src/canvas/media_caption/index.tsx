import Image from "next/image"
import Oembed from "@components/elements/oembed"
import Link from "@components/elements/link"
import Wysiwyg from "@components/elements/wysiwyg"
import {CanvasImage, getCanvasImageUrl, isExternalImage} from "@lib/canvas/canvas-props"

type Props = {
  image?: CanvasImage
  videoUrl?: string
  caption?: string
  link?: string
  linkText?: string
}

/**
 * Drupal Canvas Media with Caption component, matching the Media with Caption paragraph.
 */
const CanvasMediaCaption = ({image, videoUrl, caption, link, linkText}: Props) => {
  const imageUrl = getCanvasImageUrl(image)

  return (
    <figure className="centered xl:max-w-1200">
      {imageUrl && (
        <div className="relative aspect-video w-full">
          <Image
            className="object-cover"
            src={imageUrl}
            alt={image?.alt || ""}
            fill
            sizes="(max-width: 768px) 100vw, 1000px"
            unoptimized={isExternalImage(imageUrl)}
          />
        </div>
      )}
      {!imageUrl && videoUrl && <Oembed url={videoUrl} />}

      <figcaption className="color text-right type-0 text-cool-grey">
        {link && <Link href={link}>{linkText || link}</Link>}
        <Wysiwyg html={caption} />
      </figcaption>
    </figure>
  )
}

export default CanvasMediaCaption
