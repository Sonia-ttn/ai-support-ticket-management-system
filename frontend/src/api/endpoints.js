import client from './client.js';

// ---------------------------------------------------------------------------
// API endpoint functions
// ---------------------------------------------------------------------------
// Thin wrappers over the shared Axios instance. Each function performs one HTTP
// call against the Express REST API and returns `response.data` (the parsed
// JSON body). The Redux `createAsyncThunk` thunks (added in later tasks) wrap
// these functions and handle pending/fulfilled/rejected state.
// ---------------------------------------------------------------------------

/**
 * Build a query-params object, omitting null/undefined/empty-string values so
 * we never send blank filters (e.g. `?status=`).
 */
function buildParams(source) {
  const params = {};
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined && value !== null && value !== '') {
      params[key] = value;
    }
  }
  return params;
}

/** GET /tickets — list tickets, optionally filtered by status/priority/keyword. */
export async function getTickets({ status, priority, q } = {}) {
  const response = await client.get('/tickets', {
    params: buildParams({ status, priority, q }),
  });
  return response.data;
}

/** GET /tickets/:id — fetch a single ticket (with its comments). */
export async function getTicketById(id) {
  const response = await client.get(`/tickets/${id}`);
  return response.data;
}

/** POST /tickets — create a new ticket. */
export async function createTicket({ title, description, priority, assignedTo }) {
  const response = await client.post('/tickets', {
    title,
    description,
    priority,
    assignedTo,
  });
  return response.data;
}

/** PATCH /tickets/:id — edit title/description/priority. */
export async function updateTicket(id, changes) {
  const response = await client.patch(`/tickets/${id}`, changes);
  return response.data;
}

/** PATCH /tickets/:id/assignee — assign or reassign the ticket. */
export async function assignTicket(id, assignedTo) {
  const response = await client.patch(`/tickets/${id}/assignee`, { assignedTo });
  return response.data;
}

/** PATCH /tickets/:id/status — transition the ticket status. */
export async function transitionStatus(id, status) {
  const response = await client.patch(`/tickets/${id}/status`, { status });
  return response.data;
}

/** GET /tickets/:id/comments — list a ticket's comments (ascending by createdAt). */
export async function getComments(ticketId) {
  const response = await client.get(`/tickets/${ticketId}/comments`);
  return response.data;
}

/** POST /tickets/:id/comments — add a comment to a ticket. */
export async function addComment(ticketId, message) {
  const response = await client.post(`/tickets/${ticketId}/comments`, { message });
  return response.data;
}

/** GET /users — list seeded users (for the assignee dropdown). */
export async function getUsers() {
  const response = await client.get('/users');
  return response.data;
}
