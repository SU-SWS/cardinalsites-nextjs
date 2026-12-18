import {fetchPage} from "@drupal-canvas/headless/server"
import {cacheTag} from "next/cache"
import {buildHeaders} from "@lib/gql/gql-client"

/**
 * A published Drupal Canvas page, as the Canvas content API returns it.
 */
export type CanvasPage = NonNullable<Awaited<ReturnType<typeof fetchPage>>>

/**
 * Fetch the published Drupal Canvas page at a path, cached like a node route.
 *
 * Uses the core SDK fetch without a draft session: it reads no cookies, so it can live in a
 * `use cache` scope and keep the catch-all route static. Drafts render through the
 * `/canvas-preview` route instead. Requests carry the same credentials as GraphQL, which an
 * intranet site needs to see anything at all.
 *
 * @param path Site-relative path, such as a Canvas page's alias.
 *
 * @returns The page, or null when Drupal can't show it.
 * @throws When Drupal can't be reached. A thrown error is never cached, so a good copy stays.
 */
export const getCanvasPage = async (path: string): Promise<CanvasPage | null> => {
  "use cache: remote"

  cacheTag("all-cache", "paths", `paths:${path}`)
  return fetchPage(path, {
    baseUrl: (process.env.CANVAS_SITE_URL || process.env.NEXT_PUBLIC_DRUPAL_BASE_URL) as string,
    fetchImpl: (url, init) => fetch(url, {...init, headers: buildHeaders(init?.headers)}),
  })
}
