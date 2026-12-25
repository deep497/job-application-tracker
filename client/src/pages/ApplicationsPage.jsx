import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteApplication,
  getApplications,
  getStats,
  saveApplication,
} from '../api/applications.js';
import ApplicationFilters from '../components/ApplicationFilters.jsx';
import ApplicationForm from '../components/ApplicationForm.jsx';
import ApplicationList from '../components/ApplicationList.jsx';
import StatusCounts from '../components/StatusCounts.jsx';

const emptyCounts = { Applied: 0, Interview: 0, Offer: 0, Rejected: 0 };

function getFieldErrors(errors) {
  if (!Array.isArray(errors)) return {};
  return errors.reduce((result, error) => {
    if (error.field) result[error.field] = error.message;
    return result;
  }, {});
}

export default function ApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [counts, setCounts] = useState(emptyCounts);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const latestLoad = useRef(0);

  const loadData = useCallback(async (signal) => {
    const loadId = ++latestLoad.current;
    setLoading(true);
    setError('');
    try {
      const [applicationData, statsData] = await Promise.all([
        getApplications({ search, status, signal }),
        getStats({ signal }),
      ]);
      if (signal?.aborted || loadId !== latestLoad.current) return;
      setApplications(applicationData);
      setCounts(statsData);
    } catch (requestError) {
      if (
        signal?.aborted ||
        requestError.name === 'AbortError' ||
        loadId !== latestLoad.current
      ) {
        return;
      }
      setError(requestError.message);
    } finally {
      if (!signal?.aborted && loadId === latestLoad.current) {
        setLoading(false);
      }
    }
  }, [search, status]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => loadData(controller.signal), 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadData]);

  async function submitApplication(values) {
    setSaving(true);
    setError('');
    setFieldErrors({});
    try {
      await saveApplication(values, editing?._id);
      setEditing(null);
      await loadData();
    } catch (requestError) {
      setError(requestError.message);
      setFieldErrors(getFieldErrors(requestError.errors));
    } finally {
      setSaving(false);
    }
  }

  async function removeApplication(application) {
    const confirmed = window.confirm(`Delete the application for ${application.company}?`);
    if (!confirmed) return;

    setError('');
    try {
      await deleteApplication(application._id);
      if (editing?._id === application._id) setEditing(null);
      await loadData();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function startEditing(application) {
    setEditing(application);
    setFieldErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEditing() {
    setEditing(null);
    setFieldErrors({});
  }

  return (
    <main className="page-shell">
      <header className="page-header">
        <div>
          <p className="eyebrow">Career dashboard</p>
          <h1>Job applications</h1>
          <p className="page-subtitle">Keep track of every opportunity, all in one place.</p>
        </div>
        <span className="header-mark" aria-hidden="true">JT</span>
      </header>

      <StatusCounts counts={counts} loading={loading} />

      <ApplicationForm
        application={editing}
        saving={saving}
        fieldErrors={fieldErrors}
        onSubmit={submitApplication}
        onCancel={cancelEditing}
      />

      <section className="applications-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Your pipeline</p>
            <h2>Applications</h2>
          </div>
          <span className="result-count">{applications.length} shown</span>
        </div>

        <ApplicationFilters
          search={search}
          status={status}
          onSearch={setSearch}
          onStatus={setStatus}
        />

        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => loadData()} aria-label="Retry request">Retry</button>
          </div>
        )}

        {loading ? (
          <div className="loading-state" role="status">Loading applications…</div>
        ) : (
          <ApplicationList
            applications={applications}
            onEdit={startEditing}
            onDelete={removeApplication}
          />
        )}
      </section>
    </main>
  );
}
