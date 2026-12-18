import {createDraftRouteHandlers} from "@drupal-canvas/headless-next"

// Drupal Canvas: redeems a preview assertion and starts the editor's draft session.
export const GET = createDraftRouteHandlers().draft.GET
