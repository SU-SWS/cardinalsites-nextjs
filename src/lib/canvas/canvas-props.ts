/**
 * Prop shapes Drupal Canvas sends to front-end components, and helpers to adapt them to the site's
 * pattern components.
 */

/**
 * An image prop (`$ref: json-schema-definitions://canvas.module/image`).
 */
export type CanvasImage = {
  src?: string
  alt?: string
  width?: number
  height?: number
}

/**
 * Heading level choices offered on Canvas components. `div` keeps the text out of the outline.
 */
export type CanvasHeadingLevel = "h2" | "h3" | "h4" | "div"

/**
 * The url to give next/image for a Canvas image prop.
 *
 * Canvas appends an `?alternateWidths=` uri template to the original file url. The site lets the image
 * optimizer handle widths instead, and its remote pattern only accepts Drupal file urls with no query
 * string, so drop the query and make a root-relative url absolute.
 */
export const getCanvasImageUrl = (image?: CanvasImage | null): string | undefined => {
  if (!image?.src) return

  const base = process.env.NEXT_PUBLIC_DRUPAL_BASE_URL || "http://localhost"
  const url = new URL(image.src, base)
  url.search = ""
  return url.toString()
}

/**
 * Whether next/image should load the url as is: anything not served by Drupal, such as an example
 * image, isn't allowed through the image optimizer.
 */
export const isExternalImage = (url?: string): boolean => {
  if (!url || !process.env.NEXT_PUBLIC_DRUPAL_BASE_URL) return false
  return new URL(url).host !== new URL(process.env.NEXT_PUBLIC_DRUPAL_BASE_URL).host
}

/**
 * A content entity reference prop (`$ref: json-schema-definitions://canvas.module/content-entity-reference`):
 * the entity's bundle and url, plus the fields the component lists in `dataDependencies.entityFields`.
 */
export type CanvasEntityReference = {
  __type: string
  __url: string | null
  title?: string
}
