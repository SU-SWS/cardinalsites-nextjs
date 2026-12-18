import {ReactNode, Suspense} from "react"
import CanvasComponentTree from "@drupal-canvas/headless-next/CanvasComponentTree"
import type {Page} from "@drupal-canvas/headless"
import {EntityTeaser} from "@components/paragraphs/stanford-entity/entity-paragraph"
import {ServerRenderedProvider, teaserKey} from "@components/canvas/server-rendered"
import type {CanvasEntityReference} from "@lib/canvas/canvas-props"

/**
 * A Drupal Canvas page: its document head and its component tree.
 *
 * Shared by the static catch-all (published pages) and the Canvas preview route (drafts).
 */
const CanvasPage = ({page}: {page: Page}) => (
  <>
    <CanvasPageMetadata head={page.head} />
    <div className="my-32 centered">
      <ServerRenderedProvider value={getServerRendered(page.content)}>
        <CanvasComponentTree tree={page.content} context={page.context} preview={page.isPreview} />
      </ServerRenderedProvider>
    </div>
  </>
)

/**
 * Drupal's metatags for the page. Drupal's title already includes the site name.
 */
const CanvasPageMetadata = ({head}: {head: Page["head"]}) => (
  <>
    <title>{head.title}</title>
    {head.meta?.map((attributes, i) => (
      <meta key={`meta-${i}`} {...attributes} />
    ))}
  </>
)

type TreeElement = {type?: string; props?: Record<string, unknown>}

/**
 * Render the server content the page's components need: the NodeCards for every Teaser.
 * @see components/canvas/server-rendered.tsx
 */
const getServerRendered = (content: Page["content"]): Record<string, ReactNode> => {
  const elements: Record<string, TreeElement> =
    content && "elements" in content ? (content.elements as Record<string, TreeElement>) : {}
  const rendered: Record<string, ReactNode> = {}

  Object.values(elements).forEach(element => {
    if (element.type?.replace(/^js\./, "") !== "teaser") return

    const headingLevel = element.props?.heading ? "h3" : "h2"
    const items = (element.props?.items as CanvasEntityReference[] | undefined) || []
    items.forEach(item => {
      if (!item?.__url) return
      rendered[teaserKey(item.__url, headingLevel)] = (
        <Suspense>
          <EntityTeaser entityPath={item.__url} headingLevel={headingLevel} />
        </Suspense>
      )
    })
  })
  return rendered
}

export default CanvasPage
