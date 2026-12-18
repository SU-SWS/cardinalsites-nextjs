import {
  AllNodesQuery,
  AllNodesQueryVariables,
  ConfigPagesQuery,
  ConfigPagesUnion,
  CourseFiltersTermsDocument,
  CourseFiltersTermsQuery,
  EventFiltersTermsDocument,
  EventFiltersTermsQuery,
  MediaContentFiltersTermsDocument,
  MediaContentFiltersTermsQuery,
  MenuAvailable,
  MenuItem,
  MenuDocument,
  MenuQuery,
  NewsSpotlightFiltersTermsDocument,
  NewsSpotlightFiltersTermsQuery,
  NodeUnion,
  OpportunityFiltersTermsDocument,
  OpportunityFiltersTermsQuery,
  PersonFiltersTermsDocument,
  PersonFiltersTermsQuery,
  PublicationFiltersTermsDocument,
  PublicationFiltersTermsQuery,
  RouteQuery,
  RouteRedirect,
  StanfordBasicSiteSetting,
  TermInterface,
  AllNodesDocument,
  ConfigPagesDocument,
  RouteDocument,
  AllRedirectsQuery,
  AllRedirectsDocument,
} from "@lib/gql/__generated__/graphql"
import {describeError, GraphqlError, graphqlClient} from "@lib/gql/gql-client"
import {FilterGroup} from "@components/views/filtered-list-view/filtered-list-view.client"
import {FilterVocabs} from "@lib/gql/filter-vocabs"
import {cacheLife, cacheTag} from "next/cache"

/**
 * Log a failed Drupal request from inside a `use cache` function and keep its fallback short-lived.
 *
 * A failure is not a real answer, so it must not be cached for as long as one. Pages that render the
 * fallback also take this shorter lifetime, so they try Drupal again within minutes. Only call this
 * inside a cache scope, and only once per invocation (it sets the scope's cacheLife).
 */
export const cacheFailure = (context: string, error: unknown) => {
  console.warn(`${context}: ${describeError(error)}`)
  cacheLife("minutes")
}

/** Resolved result of a route lookup: an entity, a redirect, or neither when the lookup failed. */
type RouteResult<T extends NodeUnion> = {
  entity?: T
  redirect?: {url: RouteRedirect["url"]; permanent: boolean}
  /**
   * Drupal routed the path, but not to a node GraphQL can return, such as a Drupal Canvas page.
   */
  nonNodeRoute?: boolean
}

/**
 * Resolve a Drupal path to its entity or a redirect URL.
 *
 * @param path         Site-relative path (e.g. `/about/team`).
 * @param previewMode  When `true`, uses admin credentials so unpublished content is visible.
 * @param teaser       When `true`, Drupal returns a reduced field set suitable for list views.
 *
 * @returns `{ entity }` for real pages, `{ redirect }` for 3xx routes, or `{}` when the path doesn't exist.
 *   A teaser lookup also returns `{}` when Drupal fails, so one card can't break the page around it.
 * @throws {ClientError} When a full (non-teaser, non-preview) lookup fails. The page render fails with it,
 *   so a cached copy of the page keeps being served instead of being replaced by a "not found".
 */
export const getEntityFromPath = async <T extends NodeUnion>(
  path: string,
  previewMode?: boolean,
  teaser?: boolean
): Promise<RouteResult<T>> => {
  // Preview renders draft content, which changes on every editor save. Caching it would leave an
  // editor looking at a stale draft until Drupal happened to fire a revalidation for that path, so
  // preview requests go straight to Drupal and only published content is cached.
  if (!previewMode) return getCachedEntityFromPath<T>(path, teaser)

  try {
    return await requestEntityFromPath<T>(path, true, teaser)
  } catch (e) {
    console.warn(`Unable to fetch preview of ${path}: ${describeError(e)}`)
    return {}
  }
}

const getCachedEntityFromPath = async <T extends NodeUnion>(
  path: string,
  teaser?: boolean
): Promise<RouteResult<T>> => {
  "use cache: remote"

  cacheTag("all-cache", "paths", `paths:${path}`)
  try {
    // A path Drupal doesn't know resolves without an error, so a real "not found" is cached normally.
    return await requestEntityFromPath<T>(path, false, teaser)
  } catch (e) {
    // A teaser is a card within some other page: show the page without it, and retry soon.
    if (teaser) {
      cacheFailure(`Unable to fetch teaser of ${path}`, e)
      return {}
    }

    // A failure is not a "not found". Rendering a 404 here would replace a good cached page, and tell
    // search engines the page is gone. Failing the render instead keeps the last good copy in the cache
    // (or returns an error status when there isn't one). A thrown error is never cached.
    console.warn(`Unable to fetch ${path}: ${describeError(e)}`)
    throw e
  }
}

const requestEntityFromPath = async <T extends NodeUnion>(
  path: string,
  previewMode: boolean,
  teaser?: boolean
): Promise<RouteResult<T>> => {
  // Errors are left to the caller: only a cached caller can shorten the cache lifetime.
  let query: RouteQuery
  try {
    query = await graphqlClient(undefined, previewMode).request<RouteQuery>(RouteDocument, {
      path,
      teaser: !!teaser,
    })
  } catch (e) {
    // Drupal routed the path to an entity type the GraphQL schema doesn't expose, such as a Drupal
    // Canvas page. That's an answer, not a failure.
    if (isUnexposedRouteEntity(e)) return {nonNodeRoute: true}
    throw e
  }

  if (query.route?.__typename === "RouteRedirect")
    return {redirect: {url: query.route.url, permanent: query.route.status === 301}}

  // RouteInternal carries the resolved Drupal entity; cast to the caller's expected node type.
  const entity: T | undefined =
    query.route?.__typename === "RouteInternal" && query.route.entity ? (query.route.entity as T) : undefined

  if (!entity && query.route?.__typename === "RouteInternal") return {nonNodeRoute: true}
  return {entity}
}

/**
 * Whether a route lookup failed only because its entity isn't in the GraphQL schema.
 *
 * GraphQL Compose answers "Entity type cannot be loaded by route." at `route.entity` for those.
 */
const isUnexposedRouteEntity = (error: unknown): boolean =>
  error instanceof GraphqlError &&
  error.errors.length > 0 &&
  error.errors.every(e => e.path?.[0] === "route" && e.path?.[1] === "entity")

/**
 * Fetch every Drupal config-page bundle in a single request.
 *
 * This is the only cached step of the config-page chain, and it deliberately takes no
 * arguments: the `ConfigPages` query is argument-less, so keying a cache entry per bundle or
 * per field would issue the same request several times over and store near-duplicate copies of
 * the response. Callers select the bundle they want from the shared result instead.
 */
const getAllConfigPages = async (): Promise<ConfigPagesQuery | undefined> => {
  "use cache: remote"

  cacheTag("all-cache", "config-pages")
  try {
    return await graphqlClient().request<ConfigPagesQuery>(ConfigPagesDocument)
  } catch (e) {
    cacheFailure("Unable to fetch config pages", e)
  }
}

/**
 * Fetch the first config-page node of the given Drupal bundle type.
 *
 * Config pages are singleton site-wide settings bundles (e.g. `StanfordBasicSiteSetting`).
 * All bundles are loaded in a single `ConfigPages` request; the caller specifies which bundle
 * to return by its `__typename`.
 *
 * @param configPageType  The `__typename` of the desired config-page bundle.
 * @returns The typed config-page node, or `undefined` if not found.
 */
export const getConfigPage = async <T extends ConfigPagesUnion>(
  configPageType: ConfigPagesUnion["__typename"]
): Promise<T | undefined> => {
  const query = await getAllConfigPages()
  if (!query) return

  // Each key of ConfigPagesQuery is a bundle connection (e.g. `stanfordBasicSiteSettings`).
  // Skip `__typename` and find the first bundle whose leading node matches the requested type.
  for (const queryKey of Object.keys(query) as (keyof ConfigPagesQuery)[]) {
    if (queryKey !== "__typename" && query[queryKey]?.nodes[0]?.__typename === configPageType) {
      return query[queryKey].nodes[0] as T
    }
  }
}

/**
 * Fetch a single field from a Drupal config-page bundle.
 *
 * Convenience wrapper around {@link getConfigPage} for callers that only need one field
 * rather than the full config-page object.
 *
 * @param configPageType  The `__typename` of the config-page bundle.
 * @param fieldName       The field to extract.
 */
export const getConfigPageField = async <T extends ConfigPagesUnion, F>(
  configPageType: ConfigPagesUnion["__typename"],
  fieldName: keyof T
): Promise<F | undefined> => {
  const configPage = await getConfigPage<T>(configPageType)
  return configPage?.[fieldName] as F
}

/**
 * Fetch a raw Drupal menu tree.
 *
 * Only the menu name is an argument, because that is all the query varies on. Depth capping and
 * cleanup happen in {@link getMenu} so that callers asking for different depths of the same menu
 * share one cache entry rather than each fetching the full tree from Drupal.
 */
const fetchMenu = async (name?: MenuAvailable): Promise<MenuItem[]> => {
  "use cache: remote"

  cacheTag("all-cache", "menus", `menu:${name?.toLowerCase() ?? "main"}`)

  try {
    const menu = await graphqlClient().request<MenuQuery>(MenuDocument, {name})
    return (menu.menu?.items ?? []) as MenuItem[]
  } catch (e) {
    cacheFailure(`Unable to fetch the ${name?.toLowerCase() ?? "main"} menu`, e)
    return []
  }
}

/**
 * Fetch and clean a Drupal menu tree.
 *
 * Removes items whose title is `"Inaccessible"` (Drupal's placeholder for nodes the current
 * user cannot access), normalises the home-page URL alias back to `/`, and optionally caps the
 * returned depth.
 *
 * @param name       Drupal menu machine name (defaults to `MAIN` when omitted).
 * @param maxLevels  Maximum nesting depth to return. `0` returns only top-level items.
 */
export const getMenu = async (name?: MenuAvailable, maxLevels?: number): Promise<MenuItem[]> => {
  // Neither of these depends on the other, so don't make the menu wait on the home page lookup. If Drupal
  // can't resolve the home page, the menu still renders, linking to the home page's alias instead of "/".
  const [homePath, menuItems] = await Promise.all([getHomePagePath().catch(() => undefined), fetchMenu(name)])

  // Rebuild the tree instead of mutating it in place: `menuItems` comes straight out of a cache
  // entry, and the in-memory tier can hand the same objects to every caller.
  const clean = (items: MenuItem[], level: number): MenuItem[] => {
    // Stop recursing once the caller's requested depth is reached.
    if ((maxLevels || maxLevels === 0) && level > maxLevels) return []

    return items
      .filter(item => item.title !== "Inaccessible")
      .map(item => ({
        ...item,
        // Normalise the home-page path alias so links always resolve to "/".
        url: item.url === homePath ? "/" : item.url,
        children: clean(item.children, level + 1),
      }))
  }
  return clean(menuItems, 0)
}

/**
 * Fetch every published node across all content types for static-path generation.
 *
 * The `AllNodes` query returns up to 1 000 nodes per content type per page. This function
 * pages through all content types using per-type cursors until every type reports no next
 * page.
 *
 * @returns A flat array of all published `NodeUnion` nodes.
 */
export const getAllNodes = async () => {
  "use cache: remote"

  cacheTag("all-cache", "nodes")
  const nodes: NodeUnion[] = []
  let fetchMore = true
  const cursors: Omit<AllNodesQueryVariables, "first"> = {}

  while (fetchMore) {
    let nodeQuery: AllNodesQuery
    try {
      nodeQuery = await graphqlClient().request<AllNodesQuery>(AllNodesDocument, {first: 1000, ...cursors})
    } catch (e) {
      // A partial list would drop nodes from static generation, so fall back to none at all.
      cacheFailure("Unable to fetch all nodes", e)
      return []
    }
    const queryKeys = Object.keys(nodeQuery) as (keyof AllNodesQuery)[]
    fetchMore = false

    queryKeys.forEach(queryKey => {
      if (queryKey === "__typename") return

      nodeQuery[queryKey]?.nodes.forEach(node => nodes.push(node as NodeUnion))

      // Advance the cursor for this content type so the next iteration fetches the next page.
      if (nodeQuery[queryKey].pageInfo.endCursor) cursors[queryKey] = nodeQuery[queryKey].pageInfo.endCursor
      if (nodeQuery[queryKey].pageInfo.hasNextPage) fetchMore = true
    })
  }

  return nodes
}

/**
 * Whether the node's page redirects to an external url instead of rendering, ie an event or news item from another
 * source, or a publication that links to its citation. Matches the redirects in the node page displays.
 */
export const isExternalRedirect = (node: NodeUnion): boolean => {
  switch (node.__typename) {
    case "NodeStanfordCourse":
      return !!node.suCourseLink?.url
    case "NodeStanfordEvent":
      return !!node.suEventSource?.url
    case "NodeStanfordMedia":
      return !!node.suMediaSource?.url
    case "NodeStanfordNews":
      return !!node.suNewsSource?.url
    case "NodeStanfordPerson":
      return !!node.suPersonSource?.url
    case "NodeStanfordPublication": {
      const citation = node.suPublicationCitation
      return !!citation && "suUrl" in citation && !!citation.suUrl?.url
    }
    default:
      return false
  }
}

export const getAllRedirectPaths = async () => {
  "use cache: remote"

  cacheTag("all-cache", "redirects")

  const paths: Array<string> = []
  let fetchMore = true
  let after = undefined

  while (fetchMore) {
    let redirectsQuery: AllRedirectsQuery
    try {
      // Need to act like it's in preview mode to bypass access restriction.
      redirectsQuery = await graphqlClient(undefined, true).request<AllRedirectsQuery>(AllRedirectsDocument, {
        first: 1000,
        after,
      })
    } catch (e) {
      cacheFailure("Unable to fetch redirects", e)
      return []
    }

    redirectsQuery.redirects.nodes.forEach(redirect => paths.push(redirect.redirectSource.url))

    after = redirectsQuery.redirects.pageInfo.endCursor
    fetchMore = redirectsQuery.redirects.pageInfo.hasNextPage
  }

  return paths
}

/**
 * Retrieve Algolia search credentials, preferring environment variables over CMS config values.
 *
 * Returns `[appId, indexName, apiKey]` when credentials are available, or an empty array when
 * Algolia is not configured. Emits a warning when credentials are sourced from the CMS rather
 * than environment variables, since storing API keys in the database is discouraged.
 *
 * Environment variables (checked first):
 * - `ALGOLIA_ID`    — Algolia Application ID
 * - `ALGOLIA_INDEX` — Index name
 * - `ALGOLIA_KEY`   — Search-only API key
 */
export const getAlgoliaCredential = async () => {
  if (process.env.ALGOLIA_ID && process.env.ALGOLIA_INDEX && process.env.ALGOLIA_KEY) {
    return [process.env.ALGOLIA_ID, process.env.ALGOLIA_INDEX, process.env.ALGOLIA_KEY]
  }

  // Fall back to the Drupal config page — fetch it once to avoid multiple round-trips.
  const configPage = await getConfigPage<StanfordBasicSiteSetting>("StanfordBasicSiteSetting")
  if (!configPage?.suSiteAlgoliaUi) return []

  const {suSiteAlgoliaId: appId, suSiteAlgoliaIndex: indexName, suSiteAlgoliaSearch: apiKey} = configPage
  if (appId) console.warn("It is recommended to set environment variables for Algolia credentials.")

  return appId && indexName && apiKey ? [appId, indexName, apiKey] : []
}

/**
 * Return the resolved path of the site's home page node.
 *
 * Drupal may assign a path alias to the front page (e.g. `/home`). This function resolves
 * it once so callers can normalise menu URLs that would otherwise point to the alias instead
 * of `/`.
 */
export const getHomePagePath = async () => {
  const {entity} = await getEntityFromPath("/")
  return entity?.path
}

/**
 * Fetch the flat list of taxonomy terms for a given filter vocabulary.
 *
 * Each vocabulary corresponds to a Drupal taxonomy used as a filterable facet on a view.
 * Terms are returned as `TermInterface` regardless of the concrete bundle type, since
 * callers only need `id`, `name`, `weight`, and `parent`.
 *
 * @param vocab  The vocabulary to query, as defined in {@link FilterVocabs}.
 */
export const getFilterTerms = async (vocab: FilterVocabs): Promise<Array<TermInterface>> => {
  "use cache: remote"

  cacheTag("all-cache", "taxonomy", `taxonomy:${vocab}`)
  try {
    switch (vocab) {
      case FilterVocabs.Courses:
        return (await graphqlClient().request<CourseFiltersTermsQuery>(CourseFiltersTermsDocument)).termCourseFilters
          .nodes as unknown as TermInterface[]

      case FilterVocabs.Events:
        return (await graphqlClient().request<EventFiltersTermsQuery>(EventFiltersTermsDocument)).termEventFilters
          .nodes as unknown as TermInterface[]

      case FilterVocabs.Media:
        return (await graphqlClient().request<MediaContentFiltersTermsQuery>(MediaContentFiltersTermsDocument))
          .termMediaContentFilters.nodes as unknown as TermInterface[]

      case FilterVocabs.News:
        return (await graphqlClient().request<NewsSpotlightFiltersTermsQuery>(NewsSpotlightFiltersTermsDocument))
          .termStanfordNewsSpotlightFilters.nodes as unknown as TermInterface[]

      case FilterVocabs.Opportunities:
        return (await graphqlClient().request<OpportunityFiltersTermsQuery>(OpportunityFiltersTermsDocument))
          .termOpportunityTagFilters.nodes as unknown as TermInterface[]

      case FilterVocabs.People:
        return (await graphqlClient().request<PersonFiltersTermsQuery>(PersonFiltersTermsDocument)).termPersonFilters
          .nodes as unknown as TermInterface[]

      case FilterVocabs.Publications:
        return (await graphqlClient().request<PublicationFiltersTermsQuery>(PublicationFiltersTermsDocument))
          .termPublicationFilters.nodes as unknown as TermInterface[]
    }
  } catch (e) {
    cacheFailure(`Unable to fetch ${vocab} filter terms`, e)
  }
  return []
}

/**
 * Build the grouped filter options for a view's filter sidebar.
 *
 * Drupal filter taxonomies use a two-level hierarchy:
 * - **Group terms** (root level — no parent in the vocab) — rendered as section headings.
 * - **Option terms** (children) — rendered as checkboxes beneath their group.
 *
 * Terms are sorted by Drupal `weight` before grouping.
 *
 * @param vocab  The vocabulary to build filter groups for.
 * @returns An array of `FilterGroup` objects, each with a `label` and its child `options`.
 */
export const getTermFilterGroups = async (vocab: FilterVocabs): Promise<Array<FilterGroup>> => {
  "use cache: remote"

  cacheTag("all-cache", "taxonomy", `taxonomy:${vocab}`)
  const filterTerms = await getFilterTerms(vocab)

  // Root-level terms are those whose parent UUID does not match any term in the flat list.
  // These become the group headings; their direct children become the selectable options.
  const groupTerms = filterTerms
    .sort((a, b) => a.weight - b.weight)
    .filter(term => !filterTerms.find(t => t.uuid === term.parent?.uuid))

  const filters: Array<FilterGroup> = []
  groupTerms.forEach(groupTerm => {
    filters.push({
      label: groupTerm.name,
      options: filterTerms
        .filter(term => term.parent?.uuid === groupTerm.uuid)
        .map(term => ({
          value: term.id,
          label: term.name,
        })),
    })
  })
  return filters
}
