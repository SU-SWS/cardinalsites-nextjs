"use client"

import {createContext, ReactNode, useContext} from "react"

/**
 * Server-rendered content for Canvas components, keyed by the component that asks for it.
 *
 * Canvas renders its component tree inside a client boundary, so components can't fetch from Drupal
 * or render server components such as NodeCard themselves. The Canvas page renders that content on
 * the server and passes it down here instead.
 * @see components/canvas/canvas-page.tsx
 */
const ServerRenderedContext = createContext<Record<string, ReactNode>>({})

export const ServerRenderedProvider = ({value, children}: {value: Record<string, ReactNode>; children: ReactNode}) => (
  <ServerRenderedContext.Provider value={value}>{children}</ServerRenderedContext.Provider>
)

/**
 * The server-rendered content for a key, if the Canvas page rendered any.
 */
export const useServerRendered = (key: string): ReactNode | undefined => useContext(ServerRenderedContext)[key]

/**
 * Key for a teaser card of the node at a path, at a heading level.
 */
export const teaserKey = (path: string, headingLevel: "h2" | "h3") => `teaser:${headingLevel}:${path}`
