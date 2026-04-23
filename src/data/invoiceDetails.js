const detailOverrides = {
  XM9141: {
    description: 'Graphic Design',
    invoiceDate: '21 Aug 2021',
    paymentDue: '20 Sep 2021',
    senderAddress: ['19 Union Terrace', 'London', 'E1 3EZ', 'United Kingdom'],
    clientAddress: ['84 Church Way', 'Bradford', 'BD1 9PB', 'United Kingdom'],
    clientEmail: 'alexgrim@mail.com',
    paymentTerms: 30,
    items: [
      { name: 'Banner Design', quantity: 1, price: 156 },
      { name: 'Email Design', quantity: 2, price: 200 },
    ],
  },
}

function createDefaultDetails(invoice) {
  const emailHandle = invoice.clientName.toLowerCase().replace(/\s+/g, '')

  return {
    description: 'General Services',
    invoiceDate: invoice.dueDate,
    paymentDue: invoice.dueDate,
    senderAddress: ['72 Main Street', 'London', 'WC1N 3AX', 'United Kingdom'],
    clientAddress: ['31 Hartfield Lane', 'Leeds', 'LS1 5DE', 'United Kingdom'],
    clientEmail: `${emailHandle}@mail.com`,
    paymentTerms: 30,
    items: [{ name: 'Invoice Services', quantity: 1, price: invoice.total }],
  }
}

export function formatCurrency(amount) {
  return `£ ${amount.toLocaleString('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function getInvoiceDetails(invoice) {
  const base = createDefaultDetails(invoice)
  const source = invoice.details || detailOverrides[invoice.id] || {}

  return {
    ...base,
    ...source,
    senderAddress: source.senderAddress || base.senderAddress,
    clientAddress: source.clientAddress || base.clientAddress,
    items: source.items || base.items,
  }
}

export function computeInvoiceTotal(items) {
  return items.reduce((sum, item) => sum + item.quantity * item.price, 0)
}

export function formatDateForDisplay(dateInput) {
  const date = new Date(dateInput)

  if (Number.isNaN(date.getTime())) {
    return dateInput
  }

  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function toIsoDate(displayDate) {
  const date = new Date(displayDate)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function computePaymentDue(issueDateIso, paymentTermsDays) {
  const issueDate = new Date(issueDateIso)

  if (Number.isNaN(issueDate.getTime())) {
    return ''
  }

  issueDate.setDate(issueDate.getDate() + Number(paymentTermsDays))
  return formatDateForDisplay(issueDate)
}
