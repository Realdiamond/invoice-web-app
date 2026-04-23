import { useEffect, useRef } from 'react'

function DeleteConfirmModal({ invoiceId, onCancel, onConfirm }) {
  const dialogRef = useRef(null)
  const cancelButtonRef = useRef(null)

  useEffect(() => {
    cancelButtonRef.current?.focus()

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCancel()
        return
      }

      if (event.key !== 'Tab' || !dialogRef.current) {
        return
      }

      const focusableSelectors =
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      const focusableElements = Array.from(
        dialogRef.current.querySelectorAll(focusableSelectors),
      )

      if (!focusableElements.length) {
        return
      }

      const first = focusableElements[0]
      const last = focusableElements[focusableElements.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      }

      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onCancel])

  return (
    <div className="delete-modal-layer">
      <button
        type="button"
        className="delete-modal__backdrop"
        onClick={onCancel}
        aria-label="Close delete confirmation"
      />

      <div
        className="delete-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
        aria-describedby="delete-modal-description"
        ref={dialogRef}
      >
        <h2 id="delete-modal-title">Confirm Deletion</h2>
        <p id="delete-modal-description">
          Are you sure you want to delete invoice #{invoiceId}? This action cannot be
          undone.
        </p>

        <div className="delete-modal__actions">
          <button
            type="button"
            className="action-btn delete-modal__cancel"
            onClick={onCancel}
            ref={cancelButtonRef}
          >
            Cancel
          </button>
          <button
            type="button"
            className="action-btn delete-modal__confirm"
            onClick={onConfirm}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteConfirmModal
