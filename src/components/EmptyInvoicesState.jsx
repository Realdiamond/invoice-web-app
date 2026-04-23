import emptyInvoiceIllustration from '../assets/empty-invoice-illustration.svg'

function EmptyInvoicesState() {
  return (
    <div className="empty-invoices" role="status" aria-live="polite">
      <img
        className="empty-invoices__illustration"
        src={emptyInvoiceIllustration}
        alt=""
        aria-hidden="true"
      />

      <h2>There is nothing here</h2>
      <p>
        Create an invoice by clicking the
        <br />
        <strong>New Invoice</strong> button and get started
      </p>
    </div>
  )
}

export default EmptyInvoicesState
