import StatusBadge from './StatusBadge'

function formatCurrency(amount) {
  return `£ ${amount.toLocaleString('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function InvoiceRow({ invoice, onOpen }) {
  return (
    <button
      type="button"
      className="invoice-row"
      aria-label={`Open invoice ${invoice.id}`}
      onClick={() => onOpen?.(invoice.id)}
    >
      <span className="invoice-row__id">
        <span className="invoice-row__hash" aria-hidden="true">
          #
        </span>
        {invoice.id}
      </span>
      <span className="invoice-row__client">{invoice.clientName}</span>
      <div className="invoice-row__amount-block">
        <span className="invoice-row__due">Due {invoice.dueDate}</span>
        <span className="invoice-row__total">{formatCurrency(invoice.total)}</span>
      </div>
      <StatusBadge status={invoice.status} />
      <span className="invoice-row__chevron" aria-hidden="true">
        <svg viewBox="0 0 10 10" focusable="false" aria-hidden="true">
          <path d="M3 1.5L6.5 5L3 8.5" />
        </svg>
      </span>
    </button>
  )
}

export default InvoiceRow
