import StatusBadge from './StatusBadge'
import { formatCurrency, getInvoiceDetails } from '../data/invoiceDetails'

function InvoiceDetailView({
  invoice,
  onBack,
  onDeleteRequest,
  onEdit,
  onMarkAsPaid,
}) {
  const details = getInvoiceDetails(invoice)

  const invoiceActions = (
    <>
      {invoice.status !== 'paid' ? (
        <button type="button" className="action-btn action-btn--edit" onClick={onEdit}>
          Edit
        </button>
      ) : null}
      <button
        type="button"
        className="action-btn action-btn--delete"
        onClick={onDeleteRequest}
      >
        Delete
      </button>
      {invoice.status === 'pending' ? (
        <button
          type="button"
          className="action-btn action-btn--mark-paid"
          onClick={() => onMarkAsPaid(invoice.id)}
        >
          Mark as Paid
        </button>
      ) : null}
    </>
  )

  return (
    <section className="invoice-detail" aria-label={`Invoice ${invoice.id} details`}>
      <button type="button" className="back-link" onClick={onBack}>
        <span aria-hidden="true">
          <svg viewBox="0 0 10 10" focusable="false" aria-hidden="true">
            <path d="M6.5 1.5L3 5l3.5 3.5" />
          </svg>
        </span>
        Go back
      </button>

      <div className="detail-status-card">
        <div className="detail-status-card__status">
          <span>Status</span>
          <StatusBadge status={invoice.status} />
        </div>

        <div className="detail-status-card__actions">{invoiceActions}</div>
      </div>

      <article className="invoice-detail-card">
        <header className="invoice-detail-card__header">
          <div>
            <h2>
              <span aria-hidden="true">#</span>
              {invoice.id}
            </h2>
            <p>{details.description}</p>
          </div>

          <address>
            {details.senderAddress.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </address>
        </header>

        <section className="invoice-detail-card__meta">
          <div className="meta-cluster">
            <div>
              <h3>Invoice Date</h3>
              <p>{details.invoiceDate}</p>
            </div>
            <div>
              <h3>Payment Due</h3>
              <p>{details.paymentDue}</p>
            </div>
          </div>

          <div className="meta-cluster">
            <h3>Bill To</h3>
            <p>{invoice.clientName}</p>
            <address>
              {details.clientAddress.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </address>
          </div>

          <div className="meta-cluster">
            <h3>Sent to</h3>
            <p>{details.clientEmail}</p>
          </div>
        </section>

        <section className="invoice-detail-card__line-items">
          <table>
            <thead>
              <tr>
                <th scope="col">Item Name</th>
                <th scope="col">Qty.</th>
                <th scope="col">Price</th>
                <th scope="col">Total</th>
              </tr>
            </thead>
            <tbody>
              {details.items.map((item) => (
                <tr key={`${item.name}-${item.quantity}-${item.price}`}>
                  <td>{item.name}</td>
                  <td>{item.quantity}</td>
                  <td>{formatCurrency(item.price)}</td>
                  <td>{formatCurrency(item.price * item.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="invoice-detail-card__line-items-mobile">
            {details.items.map((item) => (
              <div
                className="invoice-detail-card__mobile-item"
                key={`mobile-${item.name}-${item.quantity}-${item.price}`}
              >
                <div>
                  <p className="invoice-detail-card__mobile-item-name">{item.name}</p>
                  <p className="invoice-detail-card__mobile-item-meta">
                    {item.quantity} x {formatCurrency(item.price)}
                  </p>
                </div>
                <p className="invoice-detail-card__mobile-item-total">
                  {formatCurrency(item.price * item.quantity)}
                </p>
              </div>
            ))}
          </div>

          <div className="invoice-detail-card__amount-due">
            <span className="invoice-detail-card__amount-due-label-desktop">Amount Due</span>
            <span className="invoice-detail-card__amount-due-label-mobile">Grand Total</span>
            <strong>{formatCurrency(invoice.total)}</strong>
          </div>
        </section>
      </article>

      <footer className="invoice-detail-mobile-actions">
        <div className="invoice-detail-mobile-actions__inner">{invoiceActions}</div>
      </footer>
    </section>
  )
}

export default InvoiceDetailView
