const API_BASE = '../public/api';

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('api_token');
  if (options.auth !== false && token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  let result;
  try {
    result = await response.json();
  } catch {
    const err = new Error('Respon server tidak valid. Pastikan Apache dan API berjalan.');
    err.status = response.status;
    throw err;
  }

  if (!response.ok || !result.success) {
    const err = new Error(result.message || 'Request gagal');
    err.status = response.status;
    err.errors = result.errors || null;
    throw err;
  }
  return result;
}
