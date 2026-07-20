'use strict';

/**
 * HTTP-level tests for the Express API: middleware (`currentUser`,
 * `errorHandler`) and the request/response wiring through routes and
 * controllers. `ticketService`, `commentService`, and `userData` are spied on
 * (see ticketService.test.js for the rationale for using `vi.spyOn` on the
 * shared `require()`d object rather than `vi.mock()`) so these tests exercise
 * the HTTP boundary (status codes, error-body shape, header handling,
 * query-param passthrough) without a live database — business-rule
 * correctness is covered separately in the service tests.
 *
 * Priority: High.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';

const ticketService = require('../../src/services/ticketService');
const commentService = require('../../src/services/commentService');
const userData = require('../../src/data/userData');
const { ValidationError, NotFoundError, ConflictError } = require('../../src/shared/errors');

const app = require('../../src/index');

beforeEach(() => {
  vi.spyOn(ticketService, 'list');
  vi.spyOn(ticketService, 'getById');
  vi.spyOn(ticketService, 'create');
  vi.spyOn(ticketService, 'transitionStatus');
  vi.spyOn(commentService, 'create');
  vi.spyOn(userData, 'list');
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('currentUser middleware', () => {
  it('rejects a request with no X-User-Id header', async () => {
    const res = await request(app).get('/api/tickets');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(ticketService.list).not.toHaveBeenCalled();
  });

  it('rejects a non-numeric X-User-Id header', async () => {
    const res = await request(app).get('/api/tickets').set('X-User-Id', 'abc');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a zero/negative X-User-Id header', async () => {
    const res = await request(app).get('/api/tickets').set('X-User-Id', '0');

    expect(res.status).toBe(400);
  });

  it('accepts a valid numeric X-User-Id and reaches the controller', async () => {
    ticketService.list.mockResolvedValue([]);

    const res = await request(app).get('/api/tickets').set('X-User-Id', '1');

    expect(res.status).toBe(200);
    expect(ticketService.list).toHaveBeenCalled();
  });

  it('does not require X-User-Id for the health check', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('GET /api/tickets/:id', () => {
  it('returns 404 with a standard error body when the ticket does not exist', async () => {
    ticketService.getById.mockRejectedValue(new NotFoundError('Ticket not found: 999'));

    const res = await request(app).get('/api/tickets/999').set('X-User-Id', '1');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Ticket not found: 999' } });
  });

  it('returns 200 with the ticket body on success', async () => {
    ticketService.getById.mockResolvedValue({ id: 1, title: 'Bug', comments: [] });

    const res = await request(app).get('/api/tickets/1').set('X-User-Id', '1');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 1, title: 'Bug', comments: [] });
  });
});

describe('POST /api/tickets', () => {
  it('returns 400 with a standard error body for invalid input', async () => {
    ticketService.create.mockRejectedValue(new ValidationError('title is required'));

    const res = await request(app)
      .post('/api/tickets')
      .set('X-User-Id', '1')
      .send({ description: 'x', priority: 'High' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: { code: 'VALIDATION_ERROR', message: 'title is required' } });
  });

  it('passes the acting user id (from X-User-Id) through to the service call', async () => {
    ticketService.create.mockResolvedValue({ id: 1, status: 'Open' });

    await request(app)
      .post('/api/tickets')
      .set('X-User-Id', '7')
      .send({ title: 'Bug', description: 'desc', priority: 'Low' });

    expect(ticketService.create).toHaveBeenCalledWith(
      { title: 'Bug', description: 'desc', priority: 'Low', assignedTo: undefined },
      7,
    );
  });

  it('returns 201 with the created ticket on success', async () => {
    ticketService.create.mockResolvedValue({ id: 1, status: 'Open' });

    const res = await request(app)
      .post('/api/tickets')
      .set('X-User-Id', '1')
      .send({ title: 'Bug', description: 'desc', priority: 'Low' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 1, status: 'Open' });
  });
});

describe('GET /api/tickets — filter/search query params', () => {
  it('passes status, priority, and keyword query params through to the service together', async () => {
    ticketService.list.mockResolvedValue([]);

    await request(app)
      .get('/api/tickets')
      .query({ status: 'Open', priority: 'High', q: 'login' })
      .set('X-User-Id', '1');

    expect(ticketService.list).toHaveBeenCalledWith({
      status: 'Open',
      priority: 'High',
      q: 'login',
    });
  });
});

describe('PATCH /api/tickets/:id/status', () => {
  it('returns 409 with a standard error body for an illegal transition', async () => {
    ticketService.transitionStatus.mockRejectedValue(
      new ConflictError('Invalid status transition: Resolved -> In_Progress'),
    );

    const res = await request(app)
      .patch('/api/tickets/1/status')
      .set('X-User-Id', '1')
      .send({ status: 'In_Progress' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('returns 200 with the updated ticket on a legal transition', async () => {
    ticketService.transitionStatus.mockResolvedValue({ id: 1, status: 'In_Progress' });

    const res = await request(app)
      .patch('/api/tickets/1/status')
      .set('X-User-Id', '1')
      .send({ status: 'In_Progress' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('In_Progress');
  });
});

describe('POST /api/tickets/:id/comments', () => {
  it('returns 409 when the ticket is Closed', async () => {
    commentService.create.mockRejectedValue(new ConflictError('Ticket is closed and cannot be modified'));

    const res = await request(app)
      .post('/api/tickets/1/comments')
      .set('X-User-Id', '1')
      .send({ message: 'hello' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('returns 404 when the ticket does not exist', async () => {
    commentService.create.mockRejectedValue(new NotFoundError('Ticket 999 not found'));

    const res = await request(app)
      .post('/api/tickets/999/comments')
      .set('X-User-Id', '1')
      .send({ message: 'hello' });

    expect(res.status).toBe(404);
  });

  it('returns 201 with the created comment on success', async () => {
    commentService.create.mockResolvedValue({ id: 1, ticketId: 1, message: 'hello', createdBy: 1 });

    const res = await request(app)
      .post('/api/tickets/1/comments')
      .set('X-User-Id', '1')
      .send({ message: 'hello' });

    expect(res.status).toBe(201);
    expect(res.body.message).toBe('hello');
  });
});

describe('GET /api/users', () => {
  it('returns the seeded user list', async () => {
    userData.list.mockResolvedValue([{ id: 1, displayName: 'Ada Lovelace', email: 'ada@example.com' }]);

    const res = await request(app).get('/api/users').set('X-User-Id', '1');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ id: 1, displayName: 'Ada Lovelace', email: 'ada@example.com' }]);
  });
});

describe('errorHandler — unexpected errors', () => {
  it('returns a generic 500 without leaking internal error details', async () => {
    ticketService.list.mockRejectedValue(new Error('connection refused: internal db host 10.0.0.5'));

    const res = await request(app).get('/api/tickets').set('X-User-Id', '1');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' },
    });
    expect(JSON.stringify(res.body)).not.toContain('10.0.0.5');
  });
});
