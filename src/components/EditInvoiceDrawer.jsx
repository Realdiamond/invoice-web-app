import { useEffect, useRef, useState } from 'react'
import {
  computePaymentDue,
  formatCurrency,
  formatDateForDisplay,
  getInvoiceDetails,
  toIsoDate,
} from '../data/invoiceDetails'

const PAYMENT_TERM_OPTIONS = [1, 7, 14, 30]

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

function parseIsoDate(value) {
  if (!value) {
    return null
  }

  const [year, month, day] = value.split('-').map(Number)

  if (!year || !month || !day) {
    return null
  }

  const parsedDate = new Date(year, month - 1, day)

  if (
    Number.isNaN(parsedDate.getTime())
    || parsedDate.getFullYear() !== year
    || parsedDate.getMonth() !== month - 1
    || parsedDate.getDate() !== day
  ) {
    return null
  }

  return parsedDate
}

function toIsoDateString(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatCalendarInputLabel(value) {
  const parsedDate = parseIsoDate(value)

  if (!parsedDate) {
    return ''
  }

  return `${parsedDate.getDate()} ${MONTH_NAMES[parsedDate.getMonth()]} ${parsedDate.getFullYear()}`
}

function getMonthLabel(date) {
  return `${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`
}

function getPaymentTermsLabel(days) {
  return `Net ${days} Day${days === 1 ? '' : 's'}`
}

function getCalendarDays(monthDate) {
  const year = monthDate.getFullYear()
  const month = monthDate.getMonth()
  const firstDayOfMonth = new Date(year, month, 1)
  const startOffset = firstDayOfMonth.getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const totalCells = Math.max(35, Math.ceil((startOffset + daysInMonth) / 7) * 7)
  const calendarStart = new Date(year, month, 1 - startOffset)

  return Array.from({ length: totalCells }, (_, index) => {
    const date = new Date(calendarStart)
    date.setDate(calendarStart.getDate() + index)

    return {
      iso: toIsoDateString(date),
      day: date.getDate(),
      isCurrentMonth: date.getMonth() === month,
    }
  })
}

function mapCreateToForm() {
  return {
    senderStreet: '',
    senderCity: '',
    senderPostCode: '',
    senderCountry: '',
    clientName: '',
    clientEmail: '',
    clientStreet: '',
    clientCity: '',
    clientPostCode: '',
    clientCountry: '',
    issueDate: '2021-08-21',
    paymentTerms: '30',
    description: '',
    items: [],
  }
}

function mapInvoiceToForm(invoice) {
  const details = getInvoiceDetails(invoice)

  return {
    senderStreet: details.senderAddress[0] || '',
    senderCity: details.senderAddress[1] || '',
    senderPostCode: details.senderAddress[2] || '',
    senderCountry: details.senderAddress[3] || '',
    clientName: invoice.clientName || '',
    clientEmail: details.clientEmail || '',
    clientStreet: details.clientAddress[0] || '',
    clientCity: details.clientAddress[1] || '',
    clientPostCode: details.clientAddress[2] || '',
    clientCountry: details.clientAddress[3] || '',
    issueDate: toIsoDate(details.invoiceDate),
    paymentTerms: String(details.paymentTerms || 30),
    description: details.description || '',
    items: details.items.map((item) => ({
      name: item.name,
      quantity: String(item.quantity),
      price: String(item.price),
    })),
  }
}

function validate(form) {
  const errors = {}
  if (!form.senderStreet.trim()) errors.senderStreet = "can't be empty"
  if (!form.senderCity.trim()) errors.senderCity = "can't be empty"
  if (!form.senderPostCode.trim()) errors.senderPostCode = "can't be empty"
  if (!form.senderCountry.trim()) errors.senderCountry = "can't be empty"
  if (!form.clientName.trim()) errors.clientName = "can't be empty"
  if (!form.clientEmail.trim()) {
    errors.clientEmail = "can't be empty"
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.clientEmail.trim())) {
    errors.clientEmail = 'invalid email'
  }
  if (!form.clientStreet.trim()) errors.clientStreet = "can't be empty"
  if (!form.clientCity.trim()) errors.clientCity = "can't be empty"
  if (!form.clientPostCode.trim()) errors.clientPostCode = "can't be empty"
  if (!form.clientCountry.trim()) errors.clientCountry = "can't be empty"
  if (!form.description.trim()) errors.description = "can't be empty"

  // Per-item price errors
  const itemPriceErrors = {}
  form.items.forEach((item, index) => {
    if (!item.price || Number(item.price) <= 0) {
      itemPriceErrors[index] = "can't be empty"
    }
  })
  if (Object.keys(itemPriceErrors).length > 0) {
    errors.itemPrices = itemPriceErrors
  }

  const validItems = form.items.filter(
    (item) => item.name.trim() && Number(item.quantity) > 0 && Number(item.price) >= 0,
  )
  if (form.items.length === 0 || validItems.length === 0) {
    errors.items = 'An item must be added'
  }
  return errors
}

function EditInvoiceDrawer({
  mode = 'edit',
  invoice = null,
  onClose,
  onSave,
  onCreate,
}) {
  const isCreateMode = mode === 'create'
  const formBodyRef = useRef(null)
  const datePickerRef = useRef(null)
  const paymentTermsRef = useRef(null)
  const [hasScrollableBody, setHasScrollableBody] = useState(false)
  const [form, setForm] = useState(() =>
    isCreateMode ? mapCreateToForm() : mapInvoiceToForm(invoice),
  )
  const [errors, setErrors] = useState({})
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false)
  const [isPaymentTermsOpen, setIsPaymentTermsOpen] = useState(false)
  const [calendarViewDate, setCalendarViewDate] = useState(() => {
    const selectedDate = parseIsoDate(
      isCreateMode ? mapCreateToForm().issueDate : mapInvoiceToForm(invoice).issueDate,
    )

    return selectedDate || new Date(2021, 7, 1)
  })

  const displayedIssueDate = formatCalendarInputLabel(form.issueDate)
  const selectedPaymentTermsLabel = getPaymentTermsLabel(
    Number(form.paymentTerms) || PAYMENT_TERM_OPTIONS[0],
  )
  const calendarDays = getCalendarDays(calendarViewDate)

  useEffect(() => {
    const handleClickOutsidePickers = (event) => {
      if (!datePickerRef.current?.contains(event.target)) {
        setIsDatePickerOpen(false)
      }

      if (!paymentTermsRef.current?.contains(event.target)) {
        setIsPaymentTermsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutsidePickers)

    return () => {
      document.removeEventListener('mousedown', handleClickOutsidePickers)
    }
  }, [])

  useEffect(() => {
    const handleEscClose = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleEscClose)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleEscClose)
    }
  }, [onClose])

  useEffect(() => {
    const formBodyElement = formBodyRef.current

    if (!formBodyElement) {
      return
    }

    const updateScrollableState = () => {
      setHasScrollableBody(formBodyElement.scrollHeight > formBodyElement.clientHeight + 1)
    }

    updateScrollableState()

    const resizeObserver = new ResizeObserver(updateScrollableState)
    resizeObserver.observe(formBodyElement)

    const formBodyContent = formBodyElement.firstElementChild
    if (formBodyContent) {
      resizeObserver.observe(formBodyContent)
    }

    window.addEventListener('resize', updateScrollableState)

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', updateScrollableState)
    }
  }, [])

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }))

    if (submitAttempted) {
      setErrors((current) => {
        const next = { ...current }
        delete next[field]
        return next
      })
    }

    if (field === 'issueDate') {
      const parsedDate = parseIsoDate(value)

      if (parsedDate) {
        setCalendarViewDate(new Date(parsedDate.getFullYear(), parsedDate.getMonth(), 1))
      }
    }
  }

  const updateItem = (index, key, value) => {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item,
      ),
    }))
    if (submitAttempted) {
      setErrors((current) => {
        const next = { ...current }
        delete next.items
        if (key === 'price' && next.itemPrices) {
          const updatedPriceErrors = { ...next.itemPrices }
          delete updatedPriceErrors[index]
          if (Object.keys(updatedPriceErrors).length === 0) {
            delete next.itemPrices
          } else {
            next.itemPrices = updatedPriceErrors
          }
        }
        return next
      })
    }
  }

  const addItem = () => {
    setForm((current) => ({
      ...current,
      items: [...current.items, { name: '', quantity: '1', price: '0.00' }],
    }))
    if (submitAttempted) {
      setErrors((current) => { const next = { ...current }; delete next.items; return next })
    }
  }

  const removeItem = (index) => {
    setForm((current) => ({
      ...current,
      items: current.items.filter((_, itemIndex) => itemIndex !== index),
    }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const intent = event.nativeEvent.submitter?.value || 'save'
    const isDraft = intent === 'draft'

    // Drafts skip all validation
    if (!isDraft) {
      setSubmitAttempted(true)
      const validationErrors = validate(form)
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors)
        // Scroll to top of form to show errors
        formBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }
    }

    const cleanItems = form.items
      .map((item) => ({
        name: item.name.trim(),
        quantity: Number(item.quantity),
        price: Number(item.price),
      }))
      .filter((item) => item.name)

    const issueDateDisplay = formatDateForDisplay(form.issueDate)
    const paymentDue = computePaymentDue(form.issueDate, Number(form.paymentTerms))
    const total = cleanItems.reduce(
      (sum, item) => sum + item.quantity * item.price,
      0,
    )

    const payload = {
      clientName: form.clientName.trim() || invoice?.clientName || 'New Client',
      dueDate: paymentDue || invoice?.dueDate || issueDateDisplay,
      total,
      details: {
        description: form.description.trim() || 'General Services',
        invoiceDate: issueDateDisplay || invoice?.dueDate,
        paymentDue: paymentDue || invoice?.dueDate,
        senderAddress: [
          form.senderStreet.trim(),
          form.senderCity.trim(),
          form.senderPostCode.trim(),
          form.senderCountry.trim(),
        ],
        clientAddress: [
          form.clientStreet.trim(),
          form.clientCity.trim(),
          form.clientPostCode.trim(),
          form.clientCountry.trim(),
        ],
        clientEmail: form.clientEmail.trim(),
        paymentTerms: Number(form.paymentTerms),
        items: cleanItems,
      },
    }

    if (isCreateMode) {
      onCreate?.(payload, isDraft ? 'draft' : 'pending')
      return
    }

    onSave?.({
      ...invoice,
      ...payload,
    })
  }

  const goToPreviousMonth = () => {
    setCalendarViewDate((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))
  }

  const goToNextMonth = () => {
    setCalendarViewDate((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))
  }

  const selectIssueDate = (isoDate) => {
    updateField('issueDate', isoDate)
    setIsDatePickerOpen(false)
  }

  const selectPaymentTerms = (days) => {
    updateField('paymentTerms', String(days))
    setIsPaymentTermsOpen(false)
  }

  return (
    <div className="edit-drawer-layer">
      <button
        type="button"
        className="edit-drawer__backdrop"
        onClick={onClose}
        aria-label={isCreateMode ? 'Close new invoice form' : 'Close edit invoice form'}
      />

      <aside
        className="edit-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="invoice-form-title"
      >
        <form className="edit-form" onSubmit={handleSubmit}>
          <div className="edit-form__body" ref={formBodyRef}>
            <button type="button" className="edit-form__mobile-back" onClick={onClose}>
              <span aria-hidden="true">
                <svg viewBox="0 0 10 10" focusable="false" aria-hidden="true">
                  <path d="M6.5 1.5L3 5l3.5 3.5" />
                </svg>
              </span>
              Go back
            </button>

            <h2 id="invoice-form-title">
              {isCreateMode ? 'New Invoice' : `Edit #${invoice.id}`}
            </h2>

            <section className="edit-form__section">
              <h3>Bill From</h3>
              <label className={errors.senderStreet ? 'edit-form__field--error' : ''}>
                <span className="edit-form__label-row">
                  Street Address
                  {errors.senderStreet && <span className="edit-form__error-text">{errors.senderStreet}</span>}
                </span>
                <input
                  type="text"
                  value={form.senderStreet}
                  className={errors.senderStreet ? 'edit-form__control--error' : ''}
                  onChange={(event) => updateField('senderStreet', event.target.value)}
                />
              </label>

              <div className="edit-form__triple-grid">
                <label className={errors.senderCity ? 'edit-form__field--error' : ''}>
                  <span className="edit-form__label-row">
                    City
                    {errors.senderCity && <span className="edit-form__error-text">{errors.senderCity}</span>}
                  </span>
                  <input
                    type="text"
                    value={form.senderCity}
                    className={errors.senderCity ? 'edit-form__control--error' : ''}
                    onChange={(event) => updateField('senderCity', event.target.value)}
                  />
                </label>
                <label className={errors.senderPostCode ? 'edit-form__field--error' : ''}>
                  <span className="edit-form__label-row">
                    Post Code
                    {errors.senderPostCode && <span className="edit-form__error-text">{errors.senderPostCode}</span>}
                  </span>
                  <input
                    type="text"
                    value={form.senderPostCode}
                    className={errors.senderPostCode ? 'edit-form__control--error' : ''}
                    onChange={(event) => updateField('senderPostCode', event.target.value)}
                  />
                </label>
                <label className={errors.senderCountry ? 'edit-form__field--error' : ''}>
                  <span className="edit-form__label-row">
                    Country
                    {errors.senderCountry && <span className="edit-form__error-text">{errors.senderCountry}</span>}
                  </span>
                  <input
                    type="text"
                    value={form.senderCountry}
                    className={errors.senderCountry ? 'edit-form__control--error' : ''}
                    onChange={(event) => updateField('senderCountry', event.target.value)}
                  />
                </label>
              </div>
            </section>

            <section className="edit-form__section">
              <h3>Bill To</h3>
              <label className={errors.clientName ? 'edit-form__field--error' : ''}>
                <span className="edit-form__label-row">
                  Client's Name
                  {errors.clientName && <span className="edit-form__error-text">{errors.clientName}</span>}
                </span>
                <input
                  type="text"
                  value={form.clientName}
                  className={errors.clientName ? 'edit-form__control--error' : ''}
                  onChange={(event) => updateField('clientName', event.target.value)}
                />
              </label>

              <label className={errors.clientEmail ? 'edit-form__field--error' : ''}>
                <span className="edit-form__label-row">
                  Client's Email
                  {errors.clientEmail && <span className="edit-form__error-text">{errors.clientEmail}</span>}
                </span>
                <input
                  className={`edit-form__placeholder-sample${errors.clientEmail ? ' edit-form__control--error' : ''}`}
                  type="text"
                  placeholder="e.g. email@example.com"
                  value={form.clientEmail}
                  onChange={(event) => updateField('clientEmail', event.target.value)}
                />
              </label>

              <label className={errors.clientStreet ? 'edit-form__field--error' : ''}>
                <span className="edit-form__label-row">
                  Street Address
                  {errors.clientStreet && <span className="edit-form__error-text">{errors.clientStreet}</span>}
                </span>
                <input
                  type="text"
                  value={form.clientStreet}
                  className={errors.clientStreet ? 'edit-form__control--error' : ''}
                  onChange={(event) => updateField('clientStreet', event.target.value)}
                />
              </label>

              <div className="edit-form__triple-grid">
                <label className={errors.clientCity ? 'edit-form__field--error' : ''}>
                  <span className="edit-form__label-row">
                    City
                    {errors.clientCity && <span className="edit-form__error-text">{errors.clientCity}</span>}
                  </span>
                  <input
                    type="text"
                    value={form.clientCity}
                    className={errors.clientCity ? 'edit-form__control--error' : ''}
                    onChange={(event) => updateField('clientCity', event.target.value)}
                  />
                </label>
                <label className={errors.clientPostCode ? 'edit-form__field--error' : ''}>
                  <span className="edit-form__label-row">
                    Post Code
                    {errors.clientPostCode && <span className="edit-form__error-text">{errors.clientPostCode}</span>}
                  </span>
                  <input
                    type="text"
                    value={form.clientPostCode}
                    className={errors.clientPostCode ? 'edit-form__control--error' : ''}
                    onChange={(event) => updateField('clientPostCode', event.target.value)}
                  />
                </label>
                <label className={errors.clientCountry ? 'edit-form__field--error' : ''}>
                  <span className="edit-form__label-row">
                    Country
                    {errors.clientCountry && <span className="edit-form__error-text">{errors.clientCountry}</span>}
                  </span>
                  <input
                    type="text"
                    value={form.clientCountry}
                    className={errors.clientCountry ? 'edit-form__control--error' : ''}
                    onChange={(event) => updateField('clientCountry', event.target.value)}
                  />
                </label>
              </div>
            </section>

            <div className="edit-form__double-grid">
              <label className={`edit-form__date-field${isCreateMode ? '' : ' edit-form__date-field--locked'}`}>
                Invoice Date
                <div className="invoice-date-picker" ref={datePickerRef}>
                  <button
                    type="button"
                    className={`invoice-date-picker__trigger${isDatePickerOpen ? ' invoice-date-picker__trigger--open' : ''}`}
                    onClick={() => {
                      setIsPaymentTermsOpen(false)
                      setIsDatePickerOpen((current) => !current)
                    }}
                    aria-haspopup="dialog"
                    aria-expanded={isDatePickerOpen}
                    aria-label="Select invoice date"
                    disabled={!isCreateMode}
                  >
                    <span>{displayedIssueDate}</span>
                    <svg viewBox="0 0 16 16" focusable="false" aria-hidden="true">
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M13.3334 2H14C15.1027 2 16 2.89734 16 4V14C16 15.1027 15.1027 16 14 16H2C0.897339 16 0 15.1027 0 14V4C0 2.89734 0.897339 2 2 2H2.66663V0.666626C2.66663 0.298706 2.96533 0 3.33337 0H4C4.36804 0 4.66663 0.298706 4.66663 0.666626V2H11.3334V0.666626C11.3334 0.298706 11.632 0 12 0H12.6666C13.0347 0 13.3334 0.298706 13.3334 0.666626V2ZM14 14.6666C14.3673 14.6666 14.6666 14.3673 14.6666 14V6.69336H1.33337V14C1.33337 14.3673 1.63269 14.6666 2 14.6666H14Z"
                        fill="#7E88C3"
                      />
                    </svg>
                  </button>

                  {isCreateMode && isDatePickerOpen ? (
                    <div
                      className="invoice-date-picker__popover"
                      role="dialog"
                      aria-label="Calendar"
                    >
                      <div className="invoice-date-picker__header">
                        <button
                          type="button"
                          className="invoice-date-picker__nav"
                          onClick={goToPreviousMonth}
                          aria-label="Previous month"
                        >
                          <svg viewBox="0 0 7 10" focusable="false" aria-hidden="true">
                            <path d="M6 1L2 5l4 4" />
                          </svg>
                        </button>

                        <strong>{getMonthLabel(calendarViewDate)}</strong>

                        <button
                          type="button"
                          className="invoice-date-picker__nav"
                          onClick={goToNextMonth}
                          aria-label="Next month"
                        >
                          <svg viewBox="0 0 7 10" focusable="false" aria-hidden="true">
                            <path d="M1 1l4 4-4 4" />
                          </svg>
                        </button>
                      </div>

                      <div className="invoice-date-picker__grid" role="grid" aria-label="Days">
                        {calendarDays.map((day) => {
                          const isSelected = day.iso === form.issueDate

                          return (
                            <button
                              key={day.iso}
                              type="button"
                              className={`invoice-date-picker__day${day.isCurrentMonth ? '' : ' invoice-date-picker__day--outside'}${isSelected ? ' invoice-date-picker__day--selected' : ''}`}
                              onClick={() => selectIssueDate(day.iso)}
                              aria-pressed={isSelected}
                            >
                              {day.day}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ) : null}

                  <input
                    className="invoice-date-picker__native-input"
                    type="date"
                    value={form.issueDate}
                    onChange={(event) => updateField('issueDate', event.target.value)}
                    tabIndex={-1}
                    aria-hidden="true"
                    disabled={!isCreateMode}
                  />
                </div>
              </label>

              <label>
                Payment Terms
                <div className="payment-terms-picker" ref={paymentTermsRef}>
                  <button
                    type="button"
                    className={`payment-terms-picker__trigger${isPaymentTermsOpen ? ' payment-terms-picker__trigger--open' : ''}`}
                    onClick={() => {
                      setIsDatePickerOpen(false)
                      setIsPaymentTermsOpen((current) => !current)
                    }}
                    aria-haspopup="listbox"
                    aria-expanded={isPaymentTermsOpen}
                    aria-label="Select payment terms"
                  >
                    <span>{selectedPaymentTermsLabel}</span>
                    <svg viewBox="0 0 10 6" focusable="false" aria-hidden="true">
                      <path d="M1 1l4 4 4-4" />
                    </svg>
                  </button>

                  {isPaymentTermsOpen ? (
                    <div
                      className="payment-terms-picker__menu"
                      role="listbox"
                      aria-label="Payment terms"
                    >
                      {PAYMENT_TERM_OPTIONS.map((days) => {
                        const isSelected = String(days) === form.paymentTerms

                        return (
                          <button
                            key={days}
                            type="button"
                            className={`payment-terms-picker__option${isSelected ? ' payment-terms-picker__option--selected' : ''}`}
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => selectPaymentTerms(days)}
                          >
                            {getPaymentTermsLabel(days)}
                          </button>
                        )
                      })}
                    </div>
                  ) : null}
                </div>
              </label>
            </div>

            <label className={errors.description ? 'edit-form__field--error' : ''}>
              <span className="edit-form__label-row">
                Project Description
                {errors.description && <span className="edit-form__error-text">{errors.description}</span>}
              </span>
              <input
                className={`edit-form__placeholder-sample${errors.description ? ' edit-form__control--error' : ''}`}
                type="text"
                placeholder="e.g. Graphic Design Service"
                value={form.description}
                onChange={(event) => updateField('description', event.target.value)}
              />
            </label>

            <section className="edit-items">
              <h3>Item List</h3>

              <div className="edit-items__header" aria-hidden="true">
                <span>Item Name</span>
                <span>Qty.</span>
                <span>Price</span>
                <span>Total</span>
                <span></span>
              </div>

              <div className="edit-items__rows">
                {form.items.map((item, index) => {
                  const lineTotal = (Number(item.quantity) || 0) * (Number(item.price) || 0)

                  return (
                    <div className="edit-items__row" key={index}>
                      <span className="edit-items__mobile-label edit-items__mobile-label--name" aria-hidden="true">
                        Item Name
                      </span>

                      <label className="sr-only" htmlFor={`item-name-${index}`}>
                        Item name {index + 1}
                      </label>
                      <input
                        className="edit-items__input edit-items__input--name"
                        id={`item-name-${index}`}
                        type="text"
                        value={item.name}
                        onChange={(event) => updateItem(index, 'name', event.target.value)}
                        required
                      />

                      <span className="edit-items__mobile-label edit-items__mobile-label--qty" aria-hidden="true">
                        Qty.
                      </span>

                      <label className="sr-only" htmlFor={`item-qty-${index}`}>
                        Quantity {index + 1}
                      </label>
                      <input
                        className="edit-items__input edit-items__input--qty"
                        id={`item-qty-${index}`}
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(event) => updateItem(index, 'quantity', event.target.value)}
                        required
                      />

                      <span className="edit-items__mobile-label edit-items__mobile-label--price" aria-hidden="true">
                        Price
                      </span>

                      <label className="sr-only" htmlFor={`item-price-${index}`}>
                        Price {index + 1}
                      </label>
                      <input
                        className={`edit-items__input edit-items__input--price${errors.itemPrices?.[index] ? ' edit-form__control--error' : ''}`}
                        id={`item-price-${index}`}
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={item.price}
                        onChange={(event) => updateItem(index, 'price', event.target.value)}
                        onBlur={(event) => {
                          const num = parseFloat(event.target.value)
                          if (!isNaN(num)) {
                            updateItem(index, 'price', num.toFixed(2))
                          }
                        }}
                      />

                      <span className="edit-items__mobile-label edit-items__mobile-label--total" aria-hidden="true">
                        Total
                      </span>

                      <p className="edit-items__total-value">
                        {((Number(item.quantity) || 0) * (Number(item.price) || 0)).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>

                      <button
                        type="button"
                        className="edit-items__delete"
                        onClick={() => removeItem(index)}
                        aria-label={`Delete item ${index + 1}`}
                      >
                        <svg width="13" height="16" viewBox="0 0 13 16" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">
                          <path fillRule="evenodd" clipRule="evenodd" d="M8.44442 0L9.33333 0.888875H12.4444V2.66667H0V0.888875H3.11108L4 0H8.44442ZM2.66667 16C1.68442 16 0.888875 15.2045 0.888875 14.2222V3.55554H11.5555V14.2222C11.5555 15.2045 10.76 16 9.77779 16H2.66667Z" fill="#888EB0"/>
                        </svg>
                      </button>
                    </div>
                  )
                })}
              </div>

              <button type="button" className="edit-items__add" onClick={addItem}>
                + Add New Item
              </button>
            </section>

            {submitAttempted && Object.keys(errors).length > 0 && (
              <ul className="edit-form__error-summary" role="alert" aria-live="polite">
                {Object.keys(errors).some((k) => k !== 'items' && k !== 'itemPrices') && (
                  <li>- All fields must be added</li>
                )}
                {errors.itemPrices && <li>- Price must be greater than 0</li>}
                {errors.items && <li>- An item must be added</li>}
              </ul>
            )}
          </div>

          {isCreateMode ? (
            <footer
              className={`edit-form__footer edit-form__footer--create${
                hasScrollableBody ? ' edit-form__footer--with-shadow' : ''
              }`}
            >
              <button
                type="button"
                className="action-btn action-btn--discard"
                onClick={onClose}
              >
                Discard
              </button>

              <div className="edit-form__footer-actions">
                <button type="submit" value="draft" className="action-btn action-btn--save-draft">
                  Save as Draft
                </button>
                <button type="submit" value="send" className="action-btn action-btn--save">
                  Save &amp; Send
                </button>
              </div>
            </footer>
          ) : (
            <footer
              className={`edit-form__footer${
                hasScrollableBody ? ' edit-form__footer--with-shadow' : ''
              }`}
            >
              <button
                type="button"
                className="action-btn action-btn--cancel"
                onClick={onClose}
              >
                Cancel
              </button>
              <button type="submit" className="action-btn action-btn--save">
                Save Changes
              </button>
            </footer>
          )}
        </form>
      </aside>
    </div>
  )
}

export default EditInvoiceDrawer
