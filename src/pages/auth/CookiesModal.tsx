import '../../components/ui/modal.css'
import { X } from 'lucide-react'
import { useRef } from 'react'
import { useFocusTrap } from '../../hooks/useFocusTrap.ts'

interface CookiesModalProps {
  open: boolean
  titleFallback: string
  onClose: () => void
}

export function CookiesModal({ open, titleFallback, onClose }: CookiesModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null)
  useFocusTrap(open, dialogRef, onClose)

  if (!open) return null

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className="modal-dialog sf-stack"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cookies-dialog-title"
      >
        <div className="sf-row" style={{ justifyContent: 'space-between' }}>
          <h2 id="cookies-dialog-title" className="sf-heading-section">
            {titleFallback}
          </h2>
          <button
            type="button"
            className="sf-btn sf-btn--ghost"
            onClick={onClose}
            aria-label="Close cookies notice"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="sf-stack">
          <p>
            NotThatGoodWeb (NTGW) uses an HttpOnly session cookie (<code>sf_session</code>) strictly
            to maintain authenticated browser sessions.
          </p>
          <p className="sf-text-muted">
            Essential cookies must remain enabled to sign in and access your account profile,
            gradebooks, and analytics reports.
          </p>
        </div>
      </div>
    </div>
  )
}
