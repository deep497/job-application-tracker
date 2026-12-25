const statuses = ['Applied', 'Interview', 'Offer', 'Rejected'];

export default function StatusCounts({ counts, loading }) {
  return (
    <section className="status-grid" aria-label="Application counts by status">
      {statuses.map((status) => (
        <article className={`status-card status-${status.toLowerCase()}`} key={status}>
          <span className="status-name">{status}</span>
          <strong>{loading ? '—' : counts[status] ?? 0}</strong>
        </article>
      ))}
    </section>
  );
}
