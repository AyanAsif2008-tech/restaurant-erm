const BASE = '/api';
export const token = {
  get: () => localStorage.getItem('erp_token'),
  set: (value) => (value ? localStorage.setItem('erp_token', value) : localStorage.removeItem('erp_token')),
};

async function request(method, path, body) {
  const response = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token.get() && { Authorization: `Bearer ${token.get()}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 401 && path !== '/auth/login') {
    token.set(null);
    window.dispatchEvent(new Event('signed-out'));
  }
  const isJson = response.headers.get('content-type')?.includes('json');
  if (!response.ok) throw new Error((isJson && (await response.json()).message) || `Request failed (${response.status})`);
  return isJson ? response.json() : response.blob();
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body = {}) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
};

export async function download(path, filename) {
  const blob = await request('GET', path);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** Builds "?a=1&b=2", leaving out empty values. */
export const qs = (params) => {
  const text = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
  return text ? `?${text}` : '';
};
