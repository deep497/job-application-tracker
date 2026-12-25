const baseUrl = '/api/applications';

async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });
  const data = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    const error = new Error(data?.message || 'Request failed. Please try again.');
    error.errors = data?.errors || [];
    throw error;
  }

  return data;
}

export function getApplications({ search = '', status = '', signal } = {}) {
  const query = new URLSearchParams();
  if (search.trim()) query.set('search', search.trim());
  if (status) query.set('status', status);
  const suffix = query.toString();
  return request(suffix ? `${baseUrl}?${suffix}` : baseUrl, { signal });
}

export function getStats({ signal } = {}) {
  return request(`${baseUrl}/stats`, { signal });
}

export function saveApplication(application, id) {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return request(id ? `${baseUrl}/${id}` : baseUrl, {
    method: id ? 'PUT' : 'POST',
    headers: { 'X-Client-Timezone': timezone },
    body: JSON.stringify(application),
  });
}

export function deleteApplication(id) {
  return request(`${baseUrl}/${id}`, { method: 'DELETE' });
}
