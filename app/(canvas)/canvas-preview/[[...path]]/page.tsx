import {Suspense} from "react"
import {notFound, permanentRedirect, redirect} from "next/navigation"
import {CanvasRuntime} from "@drupal-canvas/headless-next/CanvasRuntime"
import {fetchPage, isPageRedirect} from "@drupal-canvas/headless-next"
import DraftIndicator from "@components/canvas/draft-indicator"
import CanvasPage from "@components/canvas/canvas-page"

/**
 * Drupal Canvas draft previews.
 *
 * The proxy rewrites requests that carry a Canvas draft session (the Canvas editor's frame) here,
 * keeping the address the editor asked for, so `/canvas-preview/about` renders `/about`. Published
 * Canvas pages render statically through the catch-all instead.
 *
 * Everything here reads the draft session cookie, so it stays inside the Suspense boundary, and
 * CanvasRuntime lives here rather than in the root layout, where it would make every page dynamic.
 */
const Page = ({params}: {params: Promise<{path?: string[]}>}) => (
  <Suspense>
    <CanvasPreview params={params} />
  </Suspense>
)

const CanvasPreview = async ({params}: {params: Promise<{path?: string[]}>}) => {
  const {path} = await params
  const page = await fetchPage(`/${(path ?? []).map(encodeURIComponent).join("/")}`)
  if (!page) notFound()

  if (isPageRedirect(page)) {
    const {statusCode, url} = page.redirect
    if (statusCode === 301 || statusCode === 308) permanentRedirect(url)
    redirect(url)
  }

  return (
    <CanvasRuntime>
      <DraftIndicator />
      <CanvasPage page={page} />
    </CanvasRuntime>
  )
}

export default Page
