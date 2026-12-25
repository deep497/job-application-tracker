function formatDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function ApplicationList({ applications, onEdit, onDelete }) {
  if (applications.length === 0) {
    return (
      <div className="empty-state">
        <span className="empty-icon" aria-hidden="true">⌕</span>
        <h3>No applications found</h3>
        <p>Try changing your search or filters, or add your first application.</p>
      </div>
    );
  }

  return (
    <div className="application-list">
      {applications.map((application) => (
        <article className="application-card" key={application._id}>
          <div className="application-main">
            <div className="application-title">
              <div>
                <h3>{application.role}</h3>
                <p className="company-name">{application.company}</p>
              </div>
              <span className={`badge badge-${application.status.toLowerCase()}`}>
                {application.status}
              </span>
            </div>
            <div className="application-meta">
              <span>Applied {formatDate(application.appliedDate)}</span>
              {application.jobLink && (
                <a href={application.jobLink} target="_blank" rel="noreferrer">View job ↗</a>
              )}
            </div>
            {application.notes && <p className="application-notes">{application.notes}</p>}
          </div>
          <div className="application-actions">
            <button className="button button-muted" type="button" onClick={() => onEdit(application)}>
              Edit
            </button>
            <button className="button button-danger" type="button" onClick={() => onDelete(application)}>
              Delete
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
