import {createDraftRouteHandlers} from "@drupal-canvas/headless-next"

// Drupal Canvas: renews the draft session in place while the editor frame stays open.
export const POST = createDraftRouteHandlers().draftRenew.POST
