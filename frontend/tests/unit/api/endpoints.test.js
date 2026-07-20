import { describe, it, expect, vi, beforeEach } from 'vitest';

// The default-exported Axios instance is mocked so these tests verify each
// endpoint function calls the correct HTTP method/URL/body and returns
// `response.data`, without making a real network request.
vi.mock('../../../src/api/client.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

const client = (await import('../../../src/api/client.js')).default;
const {
  getTickets,
  getTicketById,
  createTicket,
  updateTicket,
  assignTicket,
  transitionStatus,
  getComments,
  addComment,
  getUsers,
} = await import('../../../src/api/endpoints.js');

beforeEach(() => {
  vi.resetAllMocks();
});

describe('endpoints — getTickets', () => {
  it('requests GET /tickets and returns response.data', async () => {
    client.get.mockResolvedValue({ data: [{ id: 1 }] });

    const result = await getTickets({ status: 'Open', priority: 'High', q: 'login' });

    expect(client.get).toHaveBeenCalledWith('/tickets', {
      params: { status: 'Open', priority: 'High', q: 'login' },
    });
    expect(result).toEqual([{ id: 1 }]);
  });

  it('omits empty/undefined/null filter values from the query params', async () => {
    client.get.mockResolvedValue({ data: [] });

    await getTickets({ status: '', priority: undefined, q: null });

    expect(client.get).toHaveBeenCalledWith('/tickets', { params: {} });
  });

  it('defaults to no filters when called with no arguments', async () => {
    client.get.mockResolvedValue({ data: [] });

    await getTickets();

    expect(client.get).toHaveBeenCalledWith('/tickets', { params: {} });
  });
});

describe('endpoints — single-ticket and mutation endpoints', () => {
  it('getTicketById requests GET /tickets/:id', async () => {
    client.get.mockResolvedValue({ data: { id: 5 } });
    const result = await getTicketById(5);
    expect(client.get).toHaveBeenCalledWith('/tickets/5');
    expect(result).toEqual({ id: 5 });
  });

  it('createTicket requests POST /tickets with the ticket fields', async () => {
    client.post.mockResolvedValue({ data: { id: 1 } });
    await createTicket({ title: 'Bug', description: 'desc', priority: 'Low', assignedTo: 2 });
    expect(client.post).toHaveBeenCalledWith('/tickets', {
      title: 'Bug',
      description: 'desc',
      priority: 'Low',
      assignedTo: 2,
    });
  });

  it('updateTicket requests PATCH /tickets/:id with the given changes', async () => {
    client.patch.mockResolvedValue({ data: { id: 1, title: 'New' } });
    await updateTicket(1, { title: 'New' });
    expect(client.patch).toHaveBeenCalledWith('/tickets/1', { title: 'New' });
  });

  it('assignTicket requests PATCH /tickets/:id/assignee with assignedTo', async () => {
    client.patch.mockResolvedValue({ data: { id: 1, assignedTo: 3 } });
    await assignTicket(1, 3);
    expect(client.patch).toHaveBeenCalledWith('/tickets/1/assignee', { assignedTo: 3 });
  });

  it('transitionStatus requests PATCH /tickets/:id/status with status', async () => {
    client.patch.mockResolvedValue({ data: { id: 1, status: 'In_Progress' } });
    await transitionStatus(1, 'In_Progress');
    expect(client.patch).toHaveBeenCalledWith('/tickets/1/status', { status: 'In_Progress' });
  });
});

describe('endpoints — comments and users', () => {
  it('getComments requests GET /tickets/:id/comments', async () => {
    client.get.mockResolvedValue({ data: [{ id: 1 }] });
    const result = await getComments(1);
    expect(client.get).toHaveBeenCalledWith('/tickets/1/comments');
    expect(result).toEqual([{ id: 1 }]);
  });

  it('addComment requests POST /tickets/:id/comments with the message', async () => {
    client.post.mockResolvedValue({ data: { id: 1, message: 'hello' } });
    await addComment(1, 'hello');
    expect(client.post).toHaveBeenCalledWith('/tickets/1/comments', { message: 'hello' });
  });

  it('getUsers requests GET /users', async () => {
    client.get.mockResolvedValue({ data: [{ id: 1 }] });
    const result = await getUsers();
    expect(client.get).toHaveBeenCalledWith('/users');
    expect(result).toEqual([{ id: 1 }]);
  });
});
