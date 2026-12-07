import {createDraftRouteHandlers} from "@drupal-canvas/headless-next"

// Same-origin JSON:API proxy that Canvas components use to reach Drupal with the draft session.
export const {GET, HEAD, POST, PATCH, DELETE, OPTIONS} = createDraftRouteHandlers().jsonApiProxy
