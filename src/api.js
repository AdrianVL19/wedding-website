export class ApiError extends Error {
  constructor(status) {
    super(`RSVP API returned HTTP ${status}`);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, options) {
  const base = (process.env.REACT_APP_API_URL ?? '').replace(/\/+$/, '');
  const response = await fetch(`${base}${path}`, options);
  if (!response.ok) throw new ApiError(response.status);
  return response;
}

export async function getInvite(code) {
  const response = await request(`/api/invite/${code}`, { method: 'GET' });
  return response.json();
}

export async function saveRsvp(code, payload) {
  const response = await request(`/api/rsvp/${code}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return response.status === 204 ? null : response.json().catch(() => null);
}

export async function getAdminInvites(token) {
  const response = await request('/api/admin/invites', {
    method: 'GET',
    headers: { 'X-Admin-Token': token },
  });
  return response.json();
}

export async function updateAdminInvite(token, code, payload) {
  const response = await request(`/api/admin/invite/${code}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': token,
    },
    body: JSON.stringify(payload),
  });
  return response.json();
}
