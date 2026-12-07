import Wysiwyg from "@components/elements/wysiwyg"
import Button from "@components/elements/button"
import Image from "next/image"
import CanvasHeading from "@components/canvas/canvas-heading"
import {CanvasHeadingLevel, CanvasImage, getCanvasImageUrl, isExternalImage} from "@lib/canvas/canvas-props"
import {OverlayColors} from "@lib/@types/drupal"
import {getIdFromText} from "@lib/utils/text-tools"
import cn from "@lib/utils/className"

type Props = {
  image?: CanvasImage
  superHeader?: string
  heading?: string
  headingLevel?: CanvasHeadingLevel
  hideHeading?: boolean
  body?: string
  link?: string
  linkText?: string
  overlayPosition?: "left" | "center" | "right"
  overlayColor?: OverlayColors
}

/**
 * Drupal Canvas Banner component, matching the Banner paragraph.
 *
 * Canvas bundles its components for the browser, and the HeroBanner pattern's BlurImage builds its
 * placeholder on the server, so this repeats HeroBanner's markup with a plain next/image.
 * @see components/patterns/hero-banner.tsx
 */
const CanvasBanner = ({
  image,
  superHeader,
  heading,
  headingLevel = "h2",
  hideHeading,
  body,
  link,
  linkText,
  overlayPosition,
  overlayColor,
}: Props) => {
  const hasCard = heading || superHeader || body || link
  const id = heading && headingLevel !== "div" ? getIdFromText(heading) : undefined

  const imageUrl = getCanvasImageUrl(image)
  const Wrapper = id ? "section" : "div"

  return (
    <Wrapper aria-labelledby={id} className="@container relative rs-mb-5 md:min-h-400">
      <div
        className={cn("w-full bg-cool-grey", {
          "relative aspect-video @6xl:absolute @6xl:aspect-auto @6xl:h-full": overlayPosition !== "center",
          "absolute aspect-auto h-full": overlayPosition === "center",
        })}
      >
        {overlayPosition === "center" && (
          <div
            className={cn("relative z-10 size-full", {
              "bg-black-true/80": !overlayColor || overlayColor === "#000000",
              "bg-plum/80": overlayColor === "#620059",
              "bg-sky-dark/80": overlayColor === "#016895",
              "bg-lagunita-dark/80": overlayColor === "#006B81",
              "bg-palo-alto/80": overlayColor === "#175E54",
              "bg-stone-dark/80": overlayColor === "#544948",
            })}
          />
        )}
        {imageUrl && (
          <Image
            className="object-cover"
            src={imageUrl}
            alt={image?.alt || ""}
            fill
            sizes="100vw"
            unoptimized={isExternalImage(imageUrl)}
          />
        )}
      </div>

      {hasCard && (
        <div
          className={cn("relative z-11 flex size-full flex-col gap-20", {
            "cc items-center justify-center rs-py-4 text-center text-white @6xl:max-w-800":
              overlayPosition === "center",
            "rs-p-2 shadow-lg @6xl:z-10 @6xl:my-48 @6xl:max-w-550 @6xl:bg-white": overlayPosition !== "center",
            "@6xl:mr-40 @6xl:ml-auto": overlayPosition === "right",
            "@6xl:mr-auto @6xl:ml-40": overlayPosition === "left",
          })}
        >
          {heading && (
            <CanvasHeading
              id={id}
              level={headingLevel}
              hidden={hideHeading}
              className={cn({"no-anchor mb-0 type-2": headingLevel === "h2"})}
            >
              {heading}
            </CanvasHeading>
          )}

          {superHeader && <div className="order-first text-[.9em] font-semibold">{superHeader}</div>}

          <Wysiwyg html={body} className="type-0" />

          {link && <Button href={link}>{linkText || link}</Button>}
        </div>
      )}
    </Wrapper>
  )
}

export default CanvasBanner
