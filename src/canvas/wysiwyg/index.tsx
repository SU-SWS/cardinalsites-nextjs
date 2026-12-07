import Wysiwyg from "@components/elements/wysiwyg"

type Props = {
  body?: string
}

/**
 * Drupal Canvas WYSIWYG component. Renders Canvas's formatted text through the site's own Wysiwyg
 * component, so headings, links, tables and embeds get the same treatment as a node body.
 */
const CanvasWysiwyg = ({body}: Props) => <Wysiwyg html={body} />

export default CanvasWysiwyg
