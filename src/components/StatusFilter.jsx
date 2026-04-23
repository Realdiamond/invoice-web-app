import { useEffect, useRef, useState } from 'react'

const STATUS_OPTIONS = [
  { key: 'draft', label: 'Draft' },
  { key: 'pending', label: 'Pending' },
  { key: 'paid', label: 'Paid' },
]

function StatusFilter({ selectedStatuses, onToggleStatus }) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  return (
    <div className="filter" ref={containerRef}>
      <button
        type="button"
        className="filter__trigger"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span className="filter__trigger-desktop">Filter by status</span>
        <span className="filter__trigger-mobile">Filter</span>
        <span className={`filter__caret ${isOpen ? 'filter__caret--open' : ''}`} aria-hidden="true">
          <svg viewBox="0 0 10 6" focusable="false" aria-hidden="true">
            <path d="M1 1l4 4 4-4" />
          </svg>
        </span>
      </button>

      {isOpen && (
        <fieldset className="filter__menu" aria-label="Filter invoices by status">
          <legend className="sr-only">Filter invoices by status</legend>
          {STATUS_OPTIONS.map((option) => {
            const inputId = `status-filter-${option.key}`

            return (
              <label className="filter__option" htmlFor={inputId} key={option.key}>
                <input
                  id={inputId}
                  type="checkbox"
                  checked={selectedStatuses[option.key]}
                  onChange={() => onToggleStatus(option.key)}
                />
                <span>{option.label}</span>
              </label>
            )
          })}
        </fieldset>
      )}
    </div>
  )
}

export default StatusFilter
