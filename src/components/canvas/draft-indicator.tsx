import {draftMode} from "next/headers"
import {getDraftData, getDraftEditorOrigin, isDraftSessionExpired} from "@drupal-canvas/headless-next"
import {DraftBanner} from "@components/canvas/draft-banner"

/**
 * Server half of the Drupal Canvas draft session indicator. It gathers the session state and hands it
 * to the client banner, which runs the SDK's session lifecycle and reports status to the editor.
 *
 * Reads cookies, so render it only inside a Suspense boundary on a Canvas route.
 */
const DraftIndicator = async () => {
  const draft = await draftMode()
  if (!draft.isEnabled) return null

  const draftData = await getDraftData()

  return (
    <DraftBanner
      tokenExpiresAt={draftData?.tokenExpiresAt ?? null}
      initialExpired={!draftData || isDraftSessionExpired(draftData)}
      // Drupal's own browser-facing URL, from a signed assertion claim. Null once the session cookie is gone.
      renewUrl={draftData?.renewUrl ?? null}
      editorOrigin={getDraftEditorOrigin(draftData)}
    />
  )
}

export default DraftIndicator
