"use client"

import Wysiwyg from "@components/elements/wysiwyg"
import Button from "@components/elements/button"
import Link from "@components/elements/link"
import {H2} from "@components/elements/headers"
import {teaserKey, useServerRendered} from "@components/canvas/server-rendered"
import {CanvasEntityReference} from "@lib/canvas/canvas-props"
import {getIdFromText} from "@lib/utils/text-tools"
import cn from "@lib/utils/className"

type Props = {
  heading?: string
  headingBehavior?: "show" | "hide" | "remove"
  description?: string
  items?: CanvasEntityReference[]
  link?: string
  linkText?: string
}

/**
 * Drupal Canvas Teaser component, matching the Teaser paragraph.
 *
 * Canvas sends each picked node's url and title. The cards themselves are the site's NodeCards, which
 * the Canvas page renders on the server.
 * @see components/canvas/canvas-page.tsx
 */
const CanvasTeaser = ({heading, headingBehavior = "show", description, items = [], link, linkText}: Props) => {
  const showHeading = !!heading && headingBehavior !== "remove"
  const id = showHeading ? getIdFromText(heading) : undefined
  const Wrapper = showHeading ? "section" : "div"
  const cards = items.filter(item => !!item?.__url)

  return (
    <Wrapper className="centered mb-40 flex flex-col gap-20" aria-labelledby={id}>
      {showHeading && (
        <H2 id={id} className={cn("mb-0 text-center", {"sr-only": headingBehavior === "hide"})}>
          {heading}
        </H2>
      )}

      <Wysiwyg html={description} />

      {!!cards.length && (
        <div
          data-nosnippet
          className={cn("mb-40 grid gap-40 [&>*]:w-full", {
            "@5xl:grid-cols-2": cards.length === 2,
            "@8xl:grid-cols-3": cards.length >= 3,
          })}
        >
          {cards.map((item, i) => (
            <TeaserCard key={`${item.__url}-${i}`} item={item} headingLevel={heading ? "h3" : "h2"} />
          ))}
        </div>
      )}

      {link && (
        <Button href={link} centered>
          {linkText || link}
        </Button>
      )}
    </Wrapper>
  )
}

/**
 * The node's card, or a plain link to it until the page renders the card: a node picked in the editor
 * shows up before the preview refreshes from the server.
 */
const TeaserCard = ({item, headingLevel}: {item: CanvasEntityReference; headingLevel: "h2" | "h3"}) => {
  const card = useServerRendered(teaserKey(item.__url as string, headingLevel))
  if (card) return card

  return (
    <div className="border border-black-10 p-20 shadow-lg">
      <Link href={item.__url as string} className="type-1 font-bold">
        {item.title || item.__url}
      </Link>
    </div>
  )
}

export default CanvasTeaser
