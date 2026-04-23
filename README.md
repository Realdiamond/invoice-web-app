# Invoice Management App

A fully responsive Invoice Management Application built with **React + Vite**. Supports full CRUD, draft/pending/paid status flow, light/dark mode, status filtering, and data persistence via LocalStorage.

---

## Live Demo

> https://invoice-web-app-lime.vercel.app/

## GitHub Repository

> https://github.com/Realdiamond/invoice-web-app.git

---

## Setup Instructions

### Prerequisites

- Node.js v18+
- npm v9+

### Install & Run

```bash
# Clone the repo
git clone <your-repo-url>
cd invoice-web-app

# Install dependencies
npm install

# Start the development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build for Production

```bash
npm run build
```

---

## Architecture

```
src/
├── App.jsx                  # Root state, routing between list/detail views
├── App.css                  # All component styles + CSS custom properties (theming)
├── main.jsx                 # React entry point
├── data/
│   ├── invoices.js          # Seed data for first-load
│   └── invoiceDetails.js    # Helper utilities (date formatting, currency, data mapping)
└── components/
    ├── Sidebar.jsx          # Navigation sidebar with theme toggle
    ├── StatusFilter.jsx     # Checkbox filter (All / Draft / Pending / Paid)
    ├── InvoiceRow.jsx       # Single row in the invoice list
    ├── StatusBadge.jsx      # Coloured pill badge (draft / pending / paid)
    ├── EmptyInvoicesState.jsx  # Empty list illustration + message
    ├── InvoiceDetailView.jsx   # Full invoice detail card + action buttons
    ├── EditInvoiceDrawer.jsx   # Slide-in form for create & edit (includes custom date picker + payment terms picker)
    └── DeleteConfirmModal.jsx  # Confirmation modal with focus trap
```

### Key Design Decisions

- **Single-page, no router** — the list and detail views are toggled by `activeInvoiceId` in `App` state. This keeps the bundle tiny and removes the need for URL management while still satisfying all navigation requirements.
- **CSS custom properties for theming** — `data-theme` attribute on `:root` switches between a light and dark token set. Every component inherits tokens; no per-component theme logic needed.
- **LocalStorage persistence** — invoices and theme preference are saved on every state change via `useEffect`. No backend required; offline-first by default.
- **Controlled form with custom pickers** — the date picker and payment-terms picker are built from scratch to match the Figma design precisely, avoiding native `<input type="date">` cross-browser inconsistencies.
- **Validation runs on submit, clears per field on change** — this avoids annoying "you haven't typed yet" errors while still giving immediate feedback once the user has tried to submit.

---

## Trade-offs

| Decision | Reason | Trade-off |
|---|---|---|
| LocalStorage over IndexedDB / backend | Zero-dependency persistence, easy to reason about | Data is not shareable across devices or users |
| No router (state-based navigation) | Simplest solution for a two-view app | Deep-linking to a specific invoice is not supported |
| Inline CSS with custom properties | Avoids an extra styling library, full theming with minimal code | Larger CSS file; no tree-shaking of unused styles |
| Custom date picker | Pixel-perfect Figma match; consistent across browsers | More code to maintain vs. a library |
| HTML5 `required` removed in favour of JS validation | Allows drafts to bypass validation without `noValidate` tricks | Slightly more validation code, but much clearer intent |

---

## Accessibility Notes

- All form inputs have associated `<label>` elements (either wrapping or via `htmlFor` / `id` pairs).
- All interactive elements are native `<button>` elements — keyboard navigable and screen-reader announced by default.
- **Delete modal** traps focus within the dialog, closes on `Escape`, and moves focus to the Cancel button on open.
- **Edit drawer** closes on `Escape` and locks body scroll while open.
- `aria-modal="true"`, `aria-labelledby`, and `aria-describedby` are set on both the modal and the drawer.
- Status badges use `role="status"` semantics via colour + text — not colour alone.
- `aria-hidden="true"` used on all decorative SVG icons; visible labels used for icon-only buttons (`aria-label`).
- `role="alert"` on the "An item must be added" error message so screen readers announce it automatically.
- Focus-visible outlines are preserved (not removed) for keyboard users.
- Colour contrast meets WCAG AA in both light and dark modes.

---

## Features Beyond Requirements

- **Custom calendar date picker** — fully keyboard-accessible month navigation.
- **Custom payment-terms dropdown** — built as a proper `listbox` with `aria-selected`.
- **Scroll shadow on form footer** — the save/cancel button bar shows a drop-shadow only when the form body is scrollable, preventing it from obscuring content.
- **Seed data** — the app pre-loads realistic sample invoices on first visit so reviewers can immediately explore all features.
- **Per-field error clearing** — once the user corrects a field after a failed submit, the error on that specific field clears immediately without re-running full validation.
