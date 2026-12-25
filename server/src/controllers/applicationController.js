const Application = require('../models/Application');
const asyncHandler = require('../middleware/asyncHandler');

function httpError(status, message, errors = null) {
  const error = new Error(message);
  error.name = 'HttpError';
  error.status = status;
  error.errors = errors;
  return error;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getLocalToday(timeZone) {
  if (!timeZone) {
    throw httpError(400, 'X-Client-Timezone header is required');
  }

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    return `${values.year}-${values.month}-${values.day}`;
  } catch {
    throw httpError(400, 'Invalid client timezone', [
      { field: 'X-Client-Timezone', message: 'Use a valid IANA timezone' },
    ]);
  }
}

function normalizeAppliedDate(value, localToday) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw httpError(400, 'Validation failed', [
      { field: 'appliedDate', message: 'Use a date in YYYY-MM-DD format' },
    ]);
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw httpError(400, 'Validation failed', [
      { field: 'appliedDate', message: 'Enter a valid calendar date' },
    ]);
  }

  if (value > localToday) {
    throw httpError(400, 'Validation failed', [
      { field: 'appliedDate', message: 'Applied date cannot be in the future' },
    ]);
  }

  return date;
}

function validateId(id) {
  if (!/^[a-f\d]{24}$/i.test(id)) {
    throw httpError(400, 'Invalid application id', [
      { field: 'id', message: 'Id must be a 24-character hexadecimal value' },
    ]);
  }
}

function prepareBody(body, timeZone) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw httpError(400, 'Request body must be a JSON object');
  }

  const allowedFields = ['company', 'role', 'status', 'appliedDate', 'jobLink', 'notes'];
  const update = {};

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      update[field] = body[field];
    }
  }

  if (Object.prototype.hasOwnProperty.call(update, 'appliedDate')) {
    const localToday = getLocalToday(timeZone);
    update.appliedDate = normalizeAppliedDate(update.appliedDate, localToday);
  }

  if (update.jobLink === '') {
    update.jobLink = null;
  }

  return update;
}

const createApplication = asyncHandler(async (req, res) => {
  const application = await Application.create(
    prepareBody(req.body, req.get('X-Client-Timezone'))
  );
  res.status(201).json(application);
});

const getApplications = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};

  if (status) {
    if (typeof status !== 'string' || !Application.statuses.includes(status)) {
      throw httpError(400, 'Invalid status filter', [
        { field: 'status', message: `Status must be one of: ${Application.statuses.join(', ')}` },
      ]);
    }
    filter.status = status;
  }

  if (search) {
    if (typeof search !== 'string') {
      throw httpError(400, 'Invalid search query', [
        { field: 'search', message: 'Search must be a single string' },
      ]);
    }

    const safeSearch = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ company: safeSearch }, { role: safeSearch }];
  }

  const applications = await Application.find(filter).sort({ appliedDate: -1 });
  res.json(applications);
});

const getStats = asyncHandler(async (req, res) => {
  const counts = Object.fromEntries(Application.statuses.map((status) => [status, 0]));
  const results = await Application.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  for (const result of results) {
    counts[result._id] = result.count;
  }

  res.json(counts);
});

const getApplication = asyncHandler(async (req, res) => {
  validateId(req.params.id);
  const application = await Application.findById(req.params.id);

  if (!application) {
    throw httpError(404, 'Application not found');
  }

  res.json(application);
});

const updateApplication = asyncHandler(async (req, res) => {
  validateId(req.params.id);
  const update = prepareBody(req.body, req.get('X-Client-Timezone'));
  const application = await Application.findByIdAndUpdate(req.params.id, update, {
    returnDocument: 'after',
    runValidators: true,
    context: 'query',
  });

  if (!application) {
    throw httpError(404, 'Application not found');
  }

  res.json(application);
});

const deleteApplication = asyncHandler(async (req, res) => {
  validateId(req.params.id);
  const application = await Application.findByIdAndDelete(req.params.id);

  if (!application) {
    throw httpError(404, 'Application not found');
  }

  res.json({ message: 'Application deleted' });
});

module.exports = {
  createApplication,
  deleteApplication,
  getApplication,
  getApplications,
  getStats,
  updateApplication,
};
