import Wysiwyg from "@components/elements/wysiwyg"
import ActionLink from "@components/elements/action-link"
import Button from "@components/elements/button"
import ImageCard from "@components/patterns/image-card"
import CanvasHeading from "@components/canvas/canvas-heading"
import {CanvasHeadingLevel, CanvasImage, getCanvasImageUrl, isExternalImage} from "@lib/canvas/canvas-props"
import {getIdFromText} from "@lib/utils/text-tools"

type Props = {
  superHeader?: string
  heading?: string
  headingLevel?: CanvasHeadingLevel
  hideHeading?: boolean
  body?: string
  image?: CanvasImage
  videoUrl?: string
  link?: string
  linkText?: string
  linkStyle?: "button" | "action"
}

/**
 * Drupal Canvas Card component, matching the Card paragraph.
 */
const CanvasCard = ({
  superHeader,
  heading,
  headingLevel = "h2",
  hideHeading,
  body,
  image,
  videoUrl,
  link,
  linkText,
  linkStyle,
}: Props) => {
  const imageUrl = getCanvasImageUrl(image)
  const id = heading && headingLevel !== "div" ? getIdFromText(heading) : undefined

  return (
    <ImageCard
      aria-labelledby={id}
      imageUrl={imageUrl}
      imageAlt={image?.alt}
      imageUnoptimized={isExternalImage(imageUrl)}
      videoUrl={imageUrl ? undefined : videoUrl}
      isArticle={!!id}
    >
      {heading && (
        <CanvasHeading id={id} level={headingLevel} hidden={hideHeading}>
          {heading}
        </CanvasHeading>
      )}

      {superHeader && <div className="order-first font-semibold">{superHeader}</div>}

      <Wysiwyg html={body} />

      {link && linkStyle === "action" && <ActionLink href={link}>{linkText || link}</ActionLink>}
      {link && linkStyle !== "action" && <Button href={link}>{linkText || link}</Button>}
    </ImageCard>
  )
}

export default CanvasCard
