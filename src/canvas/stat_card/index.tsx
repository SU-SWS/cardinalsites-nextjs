import {ChevronRightIcon} from "@heroicons/react/20/solid"
import Wysiwyg from "@components/elements/wysiwyg"
import Link from "@components/elements/link"
import ReverseVisualOrder from "@components/elements/reverse-visual-order"
import CountUpNumber from "@components/elements/count-up"
import ImageCard from "@components/patterns/image-card"
import CanvasHeading from "@components/canvas/canvas-heading"
import {CanvasHeadingLevel, CanvasImage, getCanvasImageUrl, isExternalImage} from "@lib/canvas/canvas-props"
import {getIdFromText} from "@lib/utils/text-tools"
import cn from "@lib/utils/className"

type BackgroundColor =
  | "white"
  | "fog-light"
  | "black"
  | "cool-grey"
  | "stone-dark"
  | "cardinal-red"
  | "plum"
  | "lagunita"
  | "palo-alto"
  | "poppy"
  | "spirited"

type Props = {
  stat: string
  superHeader?: string
  heading?: string
  headingLevel?: CanvasHeadingLevel
  hideHeading?: boolean
  body?: string
  image?: CanvasImage
  link?: string
  linkText?: string
  linkStyle?: "link" | "button"
  backgroundColor?: BackgroundColor
  centered?: boolean
}

// Written out in full so Tailwind finds the classes.
const BACKGROUND_CLASSES: Record<BackgroundColor, string> = {
  white: "",
  "fog-light": "bg-fog-light",
  black: "bg-black",
  "cool-grey": "bg-cool-grey",
  "stone-dark": "bg-stone-dark",
  "cardinal-red": "bg-cardinal-red",
  plum: "bg-plum",
  lagunita: "bg-lagunita",
  "palo-alto": "bg-palo-alto",
  poppy: "bg-poppy",
  spirited: "bg-spirited",
}

/**
 * Split a stat like "$4.2M" into the number to count up to and the text around it.
 */
const parseStat = (stat: string) => {
  const matches = stat.match(/^(\$?)([0-9]+(?:\.[0-9]+)?)(.*)$/)
  if (!matches) return

  const [, prefix, number, suffix] = matches
  return {
    prefix: prefix || undefined,
    end: parseFloat(number),
    decimals: number.split(".")[1]?.length ?? 0,
    suffix: suffix || undefined,
  }
}

/**
 * Drupal Canvas Stat Card component, matching the Stat Card paragraph.
 */
const CanvasStatCard = ({
  stat,
  superHeader,
  heading,
  headingLevel = "h2",
  hideHeading,
  body,
  image,
  link,
  linkText,
  linkStyle,
  backgroundColor = "white",
  centered,
}: Props) => {
  const imageUrl = getCanvasImageUrl(image)
  const id = heading && headingLevel !== "div" ? getIdFromText(heading) : undefined
  const whiteText = !["white", "fog-light", "poppy", "spirited"].includes(backgroundColor)
  const count = parseStat(stat || "")

  return (
    <ImageCard
      className={cn(BACKGROUND_CLASSES[backgroundColor], {
        "text-center": centered,
        "text-white [&_a]:text-white": whiteText,
      })}
      aria-labelledby={id}
      imageUrl={imageUrl}
      imageAlt={image?.alt}
      imageUnoptimized={isExternalImage(imageUrl)}
      isArticle={!!id}
    >
      <ReverseVisualOrder>
        {heading && (
          <CanvasHeading id={id} level={headingLevel} hidden={hideHeading} className="mb-0">
            {heading}
          </CanvasHeading>
        )}

        <div>
          {superHeader && <div className="font-semibold">{superHeader}</div>}
          {count ? (
            <CountUpNumber
              {...count}
              className="text-40 font-bold @xl:text-50 @2xl:text-60"
              startOnMount={false}
              enableScrollSpy={true}
              scrollSpyOnce={true}
            />
          ) : (
            stat && <div className="text-40 font-bold @xl:text-50 @2xl:text-60">{stat}</div>
          )}
        </div>
      </ReverseVisualOrder>

      <Wysiwyg html={body} />

      {link && (
        <Link
          className={cn("group flex w-fit items-center gap-6 text-black no-underline hocus:underline", {
            "border border-black px-14 py-10": linkStyle === "button",
            "border-white text-white hocus:text-white": whiteText,
            "mx-auto": centered,
          })}
          href={link}
        >
          {linkText || link}
          {linkStyle !== "button" && (
            <ChevronRightIcon className="shrink-0 transition-all group-hocus:translate-x-1.5" width={20} />
          )}
        </Link>
      )}
    </ImageCard>
  )
}

export default CanvasStatCard
