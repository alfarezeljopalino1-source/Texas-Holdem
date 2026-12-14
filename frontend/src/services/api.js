export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {} } = options;

  const fetchOpts = {
    method,
    credentials: 'same-origin',
    headers: {
      Accept: 'application/json',
      ...headers
    }
  };

  if (body !== undefined) {
    fetchOpts.headers['Content-Type'] = 'application/json';
    fetchOpts.body = JSON.stringify(body);
  }

  const response = await fetch(path, fetchOpts);
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message = payload?.error || payload?.message || `Permintaan gagal (HTTP ${response.status}).`;
    const err = new Error(message);
    err.status = response.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}

export function buildQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '' && v !== 'Semua' && v !== 'semua') {
      search.set(k, String(v).trim());
    }
  });
  const str = search.toString();
  return str ? `?${str}` : '';
}
