"use client"

import {DraftSession} from "@drupal-canvas/headless-next/client"

type Props = {
  tokenExpiresAt: number | null
  initialExpired: boolean
  renewUrl: string | null
  editorOrigin: string | null
}

/**
 * Drupal Canvas draft session banner. The SDK owns the session lifecycle and the protocol with the
 * editor; this owns the markup. Inside the editor frame the editor shows the session status, so
 * nothing renders unless the session has expired.
 */
export const DraftBanner = (props: Props) => (
  <DraftSession {...props}>
    {({embedded, expired, path, renewUrl}) => {
      if (expired) {
        return (
          <div className="flex items-center justify-between gap-4 bg-digital-red px-4 py-2 text-white">
            <span>
              <strong>Draft preview session expired.</strong> Showing only content visible to anonymous visitors.
            </span>
            <span className="flex gap-4">
              {!embedded && renewUrl && (
                <a href={`${renewUrl}?path=${encodeURIComponent(path)}`} className="font-semibold text-white underline">
                  Renew session
                </a>
              )}
              <ExitDraftModeButton />
            </span>
          </div>
        )
      }

      if (embedded) return null

      return (
        <div className="flex items-center justify-between gap-4 bg-illuminating px-4 py-2">
          <span>
            <strong>Draft mode is active.</strong> You may be seeing unpublished content.
          </span>
          <ExitDraftModeButton />
        </div>
      )
    }}
  </DraftSession>
)

// A POST form, not a link: a GET link could be prefetched and end the session without a click.
const ExitDraftModeButton = () => (
  <form method="POST" action="/api/disable-draft">
    <button type="submit" className="cursor-pointer font-semibold underline">
      Exit draft mode
    </button>
  </form>
)
