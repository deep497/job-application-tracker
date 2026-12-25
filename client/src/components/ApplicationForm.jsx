import { useEffect, useState } from 'react';

function getLocalDate() {
  const now = new Date();
  const localTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return localTime.toISOString().slice(0, 10);
}

const emptyForm = {
  company: '',
  role: '',
  status: 'Applied',
  appliedDate: getLocalDate(),
  jobLink: '',
  notes: '',
};

function getFormValues(application) {
  if (!application) return emptyForm;
  return {
    company: application.company || '',
    role: application.role || '',
    status: application.status || 'Applied',
    appliedDate: application.appliedDate || '',
    jobLink: application.jobLink || '',
    notes: application.notes || '',
  };
}

export default function ApplicationForm({
  application,
  saving,
  fieldErrors,
  onSubmit,
  onCancel,
}) {
  const [values, setValues] = useState(getFormValues(application));

  useEffect(() => {
    setValues(getFormValues(application));
  }, [application]);

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  function submit(event) {
    event.preventDefault();
    onSubmit(values);
  }

  return (
    <form className="application-form" onSubmit={submit} noValidate>
      <div className="form-heading">
        <div>
          <p className="eyebrow">{application ? 'Update details' : 'New opportunity'}</p>
          <h2>{application ? 'Edit application' : 'Add an application'}</h2>
        </div>
        {application && (
          <button className="button button-muted" type="button" onClick={onCancel}>
            Cancel edit
          </button>
        )}
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="company">Company <span aria-hidden="true">*</span></label>
          <input id="company" name="company" maxLength="100" required value={values.company} onChange={updateField} aria-invalid={Boolean(fieldErrors.company)} aria-describedby={fieldErrors.company ? 'company-error' : undefined} />
          {fieldErrors.company && <p className="field-error" id="company-error">{fieldErrors.company}</p>}
        </div>
        <div className="field">
          <label htmlFor="role">Role <span aria-hidden="true">*</span></label>
          <input id="role" name="role" maxLength="100" required value={values.role} onChange={updateField} aria-invalid={Boolean(fieldErrors.role)} aria-describedby={fieldErrors.role ? 'role-error' : undefined} />
          {fieldErrors.role && <p className="field-error" id="role-error">{fieldErrors.role}</p>}
        </div>
        <div className="field">
          <label htmlFor="appliedDate">Applied date <span aria-hidden="true">*</span></label>
          <input id="appliedDate" name="appliedDate" type="date" required value={values.appliedDate} onChange={updateField} aria-invalid={Boolean(fieldErrors.appliedDate)} aria-describedby={fieldErrors.appliedDate ? 'appliedDate-error' : undefined} />
          {fieldErrors.appliedDate && <p className="field-error" id="appliedDate-error">{fieldErrors.appliedDate}</p>}
        </div>
        <div className="field">
          <label htmlFor="status">Status</label>
          <select id="status" name="status" value={values.status} onChange={updateField} aria-invalid={Boolean(fieldErrors.status)} aria-describedby={fieldErrors.status ? 'status-error' : undefined}>
            {['Applied', 'Interview', 'Offer', 'Rejected'].map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          {fieldErrors.status && <p className="field-error" id="status-error">{fieldErrors.status}</p>}
        </div>
        <div className="field field-wide">
          <label htmlFor="jobLink">Job link</label>
          <input id="jobLink" name="jobLink" type="url" placeholder="https://example.com/job" value={values.jobLink} onChange={updateField} aria-invalid={Boolean(fieldErrors.jobLink)} aria-describedby={fieldErrors.jobLink ? 'jobLink-error' : undefined} />
          {fieldErrors.jobLink && <p className="field-error" id="jobLink-error">{fieldErrors.jobLink}</p>}
        </div>
        <div className="field field-wide">
          <label htmlFor="notes">Notes</label>
          <textarea id="notes" name="notes" maxLength="500" rows="3" value={values.notes} onChange={updateField} aria-invalid={Boolean(fieldErrors.notes)} aria-describedby={fieldErrors.notes ? 'notes-error' : undefined} />
          <div className="field-meta">
            {fieldErrors.notes && <p className="field-error" id="notes-error">{fieldErrors.notes}</p>}
            <span>{values.notes.length}/500</span>
          </div>
        </div>
      </div>

      <div className="form-actions">
        <p className="required-note">* Required fields</p>
        <button className="button button-primary" type="submit" disabled={saving}>
          {saving ? 'Saving…' : application ? 'Save changes' : 'Add application'}
        </button>
      </div>
    </form>
  );
}
