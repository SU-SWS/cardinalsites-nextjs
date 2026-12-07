import cn from "@lib/utils/className"

type Props = {
  size?: "standard" | "reduced" | "minimal"
}

/**
 * Drupal Canvas Spacer component, matching the Spacer paragraph.
 */
const CanvasSpacer = ({size}: Props) => (
  <div
    className={cn("h-20", {
      "h-10": size === "minimal",
      "h-15": size === "reduced",
    })}
  />
)

export default CanvasSpacer
