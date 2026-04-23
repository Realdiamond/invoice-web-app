const STATUS_LABELS = {
  draft: 'Draft',
  pending: 'Pending',
  paid: 'Paid',
}

function StatusBadge({ status }) {
  const safeStatus = STATUS_LABELS[status] ? status : 'draft'

  return (
    <span className={`status-badge status-badge--${safeStatus}`}>
      <span className="status-badge__dot" aria-hidden="true"></span>
      {STATUS_LABELS[safeStatus]}
    </span>
  )
}

export default StatusBadge
