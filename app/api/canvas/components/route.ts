import {createComponentMetadataHandler} from "@drupal-canvas/headless-next"

// Drupal Canvas registers the components under src/canvas from this endpoint. Each request must carry
// a fresh preview assertion from Drupal. Reading the request keeps the handler dynamic, so it needs no
// `dynamic` segment config, which cacheComponents doesn't allow.
export const {GET, OPTIONS} = createComponentMetadataHandler()
