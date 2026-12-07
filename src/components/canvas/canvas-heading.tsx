import {ReactNode} from "react"
import {H2, H3, H4} from "@components/elements/headers"
import cn from "@lib/utils/className"
import {CanvasHeadingLevel} from "@lib/canvas/canvas-props"

type Props = {
  /**
   * Heading element, or `div` for text that shouldn't be a heading.
   */
  level?: CanvasHeadingLevel
  /**
   * Keep the heading for screen readers only.
   */
  hidden?: boolean
  id?: string
  className?: string
  children: ReactNode
}

/**
 * The heading of a Canvas component, at the level the editor chose.
 */
const CanvasHeading = ({level = "h2", hidden, id, className, children}: Props) => {
  const classes = cn(className, {"sr-only": hidden})

  switch (level) {
    case "h3":
      return (
        <H3 id={id} className={classes}>
          {children}
        </H3>
      )
    case "h4":
      return (
        <H4 id={id} className={classes}>
          {children}
        </H4>
      )
    case "div":
      return <div className={classes}>{children}</div>
    default:
      return (
        <H2 id={id} className={classes}>
          {children}
        </H2>
      )
  }
}

export default CanvasHeading
