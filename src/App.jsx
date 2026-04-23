import { useEffect, useMemo, useState } from 'react'
import DeleteConfirmModal from './components/DeleteConfirmModal'
import EmptyInvoicesState from './components/EmptyInvoicesState'
import EditInvoiceDrawer from './components/EditInvoiceDrawer'
import InvoiceDetailView from './components/InvoiceDetailView'
import InvoiceRow from './components/InvoiceRow'
import Sidebar from './components/Sidebar'
import StatusFilter from './components/StatusFilter'
import { invoiceSeedData } from './data/invoices'
import './App.css'

const STORAGE_THEME_KEY = 'invoice-theme'
const STORAGE_INVOICES_KEY = 'invoice-data'

function loadInvoices() {
  const storedInvoices = localStorage.getItem(STORAGE_INVOICES_KEY)

  if (!storedInvoices) {
    return invoiceSeedData
  }

  try {
    const parsed = JSON.parse(storedInvoices)
    return Array.isArray(parsed) ? parsed : invoiceSeedData
  } catch {
    return invoiceSeedData
  }
}

function App() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem(STORAGE_THEME_KEY) || 'light',
  )
  const [invoices, setInvoices] = useState(loadInvoices)
  const [activeInvoiceId, setActiveInvoiceId] = useState(null)
  const [isEditFormOpen, setIsEditFormOpen] = useState(false)
  const [isCreateFormOpen, setIsCreateFormOpen] = useState(false)
  const [isDeletePromptOpen, setIsDeletePromptOpen] = useState(false)
  const [selectedStatuses, setSelectedStatuses] = useState({
    draft: false,
    pending: false,
    paid: false,
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem(STORAGE_THEME_KEY, theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem(STORAGE_INVOICES_KEY, JSON.stringify(invoices))
  }, [invoices])

  const visibleInvoices = useMemo(() => {
    const activeStatuses = Object.entries(selectedStatuses)
      .filter(([, checked]) => checked)
      .map(([status]) => status)

    if (!activeStatuses.length) {
      return invoices
    }

    return invoices.filter((invoice) => activeStatuses.includes(invoice.status))
  }, [invoices, selectedStatuses])

  const activeInvoice = useMemo(
    () => invoices.find((invoice) => invoice.id === activeInvoiceId) || null,
    [activeInvoiceId, invoices],
  )

  const invoiceCountText =
    invoices.length === 0
      ? 'No invoices'
      : visibleInvoices.length === 1
        ? 'There is 1 total invoice'
        : `There are ${visibleInvoices.length} total invoices`

  const mobileInvoiceCountText =
    visibleInvoices.length === 0
      ? 'No invoices'
      : `${visibleInvoices.length} invoice${visibleInvoices.length === 1 ? '' : 's'}`

  const hasNoInvoices = visibleInvoices.length === 0 && invoices.length === 0

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === 'light' ? 'dark' : 'light'))
  }

  const toggleStatus = (status) => {
    setSelectedStatuses((current) => ({
      ...current,
      [status]: !current[status],
    }))
  }

  const openInvoice = (invoiceId) => {
    setIsCreateFormOpen(false)
    setActiveInvoiceId(invoiceId)
  }

  const closeInvoice = () => {
    setIsEditFormOpen(false)
    setIsDeletePromptOpen(false)
    setActiveInvoiceId(null)
  }

  const deleteInvoice = (invoiceId) => {
    setInvoices((current) => current.filter((invoice) => invoice.id !== invoiceId))
    setIsEditFormOpen(false)
    setIsDeletePromptOpen(false)
    setActiveInvoiceId(null)
  }

  const markInvoiceAsPaid = (invoiceId) => {
    setInvoices((current) =>
      current.map((invoice) =>
        invoice.id === invoiceId && invoice.status === 'pending'
          ? { ...invoice, status: 'paid' }
          : invoice,
      ),
    )
  }

  const openEditForm = () => {
    setIsEditFormOpen(true)
  }

  const closeEditForm = () => {
    setIsEditFormOpen(false)
  }

  const openDeletePrompt = () => {
    setIsDeletePromptOpen(true)
  }

  const closeDeletePrompt = () => {
    setIsDeletePromptOpen(false)
  }

  const confirmDeletePrompt = () => {
    if (!activeInvoice) {
      return
    }

    deleteInvoice(activeInvoice.id)
  }

  const saveInvoiceEdits = (updatedInvoice) => {
    setInvoices((current) =>
      current.map((invoice) =>
        invoice.id === updatedInvoice.id ? { ...invoice, ...updatedInvoice } : invoice,
      ),
    )
    setIsEditFormOpen(false)
  }

  const openCreateForm = () => {
    setIsCreateFormOpen(true)
  }

  const closeCreateForm = () => {
    setIsCreateFormOpen(false)
  }

  const createInvoiceId = (existingInvoices) => {
    const usedIds = new Set(existingInvoices.map((invoice) => invoice.id))

    for (let index = 0; index < 2000; index += 1) {
      const prefix = String.fromCharCode(65 + Math.floor(Math.random() * 26))
      const suffix = String.fromCharCode(65 + Math.floor(Math.random() * 26))
      const digits = String(Math.floor(Math.random() * 10000)).padStart(4, '0')
      const candidate = `${prefix}${suffix}${digits}`

      if (!usedIds.has(candidate)) {
        return candidate
      }
    }

    return `INV${Date.now().toString().slice(-6)}`
  }

  const createInvoice = (invoicePayload, status) => {
    setInvoices((current) => [
      {
        id: createInvoiceId(current),
        status,
        ...invoicePayload,
      },
      ...current,
    ])
    setIsCreateFormOpen(false)
  }

  return (
    <div className="app-shell">
      <Sidebar theme={theme} onToggleTheme={toggleTheme} />

      <main
        className={`app-main${activeInvoice ? ' app-main--detail' : ''}`}
        aria-labelledby="invoices-title"
      >
        {activeInvoice ? (
          <InvoiceDetailView
            invoice={activeInvoice}
            onBack={closeInvoice}
            onDeleteRequest={openDeletePrompt}
            onEdit={openEditForm}
            onMarkAsPaid={markInvoiceAsPaid}
          />
        ) : (
          <div className="invoices-layout">
            <header className="invoices-header">
              <div>
                <h1 id="invoices-title">Invoices</h1>
                <p>
                  <span className="invoice-count-text--desktop">{invoiceCountText}</span>
                  <span className="invoice-count-text--mobile">{mobileInvoiceCountText}</span>
                </p>
              </div>

              <div className="invoices-header__actions">
                <StatusFilter
                  selectedStatuses={selectedStatuses}
                  onToggleStatus={toggleStatus}
                />

                <button type="button" className="new-invoice-btn" onClick={openCreateForm}>
                  <span className="new-invoice-btn__plus" aria-hidden="true">
                    +
                  </span>
                  <span className="new-invoice-btn__text-desktop">New Invoice</span>
                  <span className="new-invoice-btn__text-mobile">New</span>
                </button>
              </div>
            </header>

            <section
              className={`invoice-list${hasNoInvoices ? ' invoice-list--empty' : ''}`}
              aria-label="Invoice list"
            >
              {visibleInvoices.length > 0 ? (
                <ul>
                  {visibleInvoices.map((invoice) => (
                    <li key={invoice.id}>
                      <InvoiceRow invoice={invoice} onOpen={openInvoice} />
                    </li>
                  ))}
                </ul>
              ) : hasNoInvoices ? (
                <EmptyInvoicesState />
              ) : (
                <div className="empty-filter-state">No invoices match the selected filters.</div>
              )}
            </section>
          </div>
        )}
      </main>

      {activeInvoice && isEditFormOpen ? (
        <EditInvoiceDrawer
          mode="edit"
          invoice={activeInvoice}
          onClose={closeEditForm}
          onSave={saveInvoiceEdits}
        />
      ) : null}

      {!activeInvoice && isCreateFormOpen ? (
        <EditInvoiceDrawer mode="create" onClose={closeCreateForm} onCreate={createInvoice} />
      ) : null}

      {activeInvoice && isDeletePromptOpen ? (
        <DeleteConfirmModal
          invoiceId={activeInvoice.id}
          onCancel={closeDeletePrompt}
          onConfirm={confirmDeletePrompt}
        />
      ) : null}
    </div>
  )
}

export default App
