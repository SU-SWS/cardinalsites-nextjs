import {createDraftRouteHandlers} from "@drupal-canvas/headless-next"

// Drupal Canvas: ends the draft session.
export const POST = createDraftRouteHandlers().disableDraft.POST
