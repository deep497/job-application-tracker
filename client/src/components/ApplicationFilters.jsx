const statuses = ['Applied', 'Interview', 'Offer', 'Rejected'];

export default function ApplicationFilters({ search, status, onSearch, onStatus }) {
  return (
    <section className="filters" aria-label="Filter applications">
      <div className="field">
        <label htmlFor="search">Search company or role</label>
        <input
          id="search"
          type="search"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="e.g. Acme or Designer"
        />
      </div>
      <div className="field">
        <label htmlFor="status-filter">Filter by status</label>
        <select
          id="status-filter"
          value={status}
          onChange={(event) => onStatus(event.target.value)}
        >
          <option value="">All statuses</option>
          {statuses.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </div>
    </section>
  );
}
