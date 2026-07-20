'use strict';

/**
 * Tests for the ticket service — the core business logic layer (creation,
 * listing, editing, assignment, and status transitions). The data-access layer
 * (ticketData, commentData, userData) is mocked so these tests exercise only
 * business logic (validation orchestration, the Closed-ticket guard, and the
 * state machine), not PostgreSQL. Validation and the state machine are the
 * real modules, since their behavior is exactly what we want to verify here.
 *
 * Priority: Critical (Closed-ticket enforcement, state-machine integration),
 * High (the rest).
 *
 * Mocking approach: rather than `vi.mock()` (which rewrites Vite's module
 * graph and, in this project's CJS setup, ended up registering a module
 * instance different from the one `ticketService.js` requires), each
 * data-access module is `require()`-d directly and its exported functions are
 * replaced in-place with `vi.spyOn(...).mockImplementation(...)`. Because
 * Node's `require()` cache returns the exact same object to every caller,
 * `ticketService.js` (which also does a plain `require('../data/ticketData')`)
 * sees the identical spied object — no path/specifier matching or module-graph
 * interception is involved.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const ticketData = require('../../src/data/ticketData');
const commentData = require('../../src/data/commentData');
const userData = require('../../src/data/userData');
const ticketService = require('../../src/services/ticketService');
const { ValidationError, NotFoundError, ConflictError } = require('../../src/shared/errors');

const ACTING_USER_ID = 1;

function makeTicket(overrides = {}) {
  return {
    id: 42,
    title: 'Login broken',
    description: 'Cannot log in',
    priority: 'High',
    status: 'Open',
    assignedTo: null,
    createdBy: ACTING_USER_ID,
    createdAt: new Date('2024-01-01T00:00:00Z'),
    updatedAt: new Date('2024-01-01T00:00:00Z'),
    ...overrides,
  };
}

// Spy on every data-access function actually used by ticketService, so
// `ticketData.insert`, `ticketData.findById`, etc. are real vi mock functions
// on the SAME shared object that ticketService.js requires.
beforeEach(() => {
  vi.spyOn(ticketData, 'insert');
  vi.spyOn(ticketData, 'query');
  vi.spyOn(ticketData, 'findById');
  vi.spyOn(ticketData, 'update');
  vi.spyOn(commentData, 'findByTicket');
  vi.spyOn(userData, 'exists');
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ticketService.create', () => {
  it('sets status to Open and createdBy to the acting user', async () => {
    ticketData.insert.mockResolvedValue(makeTicket());

    await ticketService.create(
      { title: 'Login broken', description: 'Cannot log in', priority: 'High' },
      ACTING_USER_ID,
    );

    expect(ticketData.insert).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'Open', createdBy: ACTING_USER_ID, assignedTo: null }),
    );
  });

  it('rejects creation when assignedTo references a non-existent user', async () => {
    userData.exists.mockResolvedValue(false);

    await expect(
      ticketService.create(
        { title: 'Login broken', description: 'Cannot log in', priority: 'High', assignedTo: 999 },
        ACTING_USER_ID,
      ),
    ).rejects.toThrow(ValidationError);

    expect(ticketData.insert).not.toHaveBeenCalled();
  });

  it('creates successfully when assignedTo references an existing user', async () => {
    userData.exists.mockResolvedValue(true);
    ticketData.insert.mockResolvedValue(makeTicket({ assignedTo: 2 }));

    const result = await ticketService.create(
      { title: 'Login broken', description: 'Cannot log in', priority: 'High', assignedTo: 2 },
      ACTING_USER_ID,
    );

    expect(result.assignedTo).toBe(2);
    expect(ticketData.insert).toHaveBeenCalledWith(expect.objectContaining({ assignedTo: 2 }));
  });

  it('rejects creation with invalid input before touching the database', async () => {
    await expect(
      ticketService.create({ title: '', description: 'x', priority: 'High' }, ACTING_USER_ID),
    ).rejects.toThrow(ValidationError);

    expect(ticketData.insert).not.toHaveBeenCalled();
  });
});

describe('ticketService.getById', () => {
  it('returns the ticket with its comments attached', async () => {
    ticketData.findById.mockResolvedValue(makeTicket());
    commentData.findByTicket.mockResolvedValue([{ id: 1, message: 'hi' }]);

    const result = await ticketService.getById(42);

    expect(result.comments).toEqual([{ id: 1, message: 'hi' }]);
    expect(result.id).toBe(42);
  });

  it('throws NotFoundError when the ticket does not exist', async () => {
    ticketData.findById.mockResolvedValue(null);

    await expect(ticketService.getById(999)).rejects.toThrow(NotFoundError);
    expect(commentData.findByTicket).not.toHaveBeenCalled();
  });
});

describe('ticketService.update', () => {
  it('updates only the provided fields', async () => {
    ticketData.findById.mockResolvedValue(makeTicket());
    ticketData.update.mockResolvedValue(makeTicket({ priority: 'Critical' }));

    const result = await ticketService.update(42, { priority: 'Critical' });

    expect(ticketData.update).toHaveBeenCalledWith(42, { priority: 'Critical' });
    expect(result.priority).toBe('Critical');
  });

  it('throws NotFoundError when the ticket does not exist', async () => {
    ticketData.findById.mockResolvedValue(null);

    await expect(ticketService.update(999, { priority: 'Low' })).rejects.toThrow(NotFoundError);
    expect(ticketData.update).not.toHaveBeenCalled();
  });

  it('rejects any update to a Closed ticket', async () => {
    ticketData.findById.mockResolvedValue(makeTicket({ status: 'Closed' }));

    await expect(ticketService.update(42, { priority: 'Low' })).rejects.toThrow(ConflictError);
    expect(ticketData.update).not.toHaveBeenCalled();
  });

  it('rejects an invalid field value even when the ticket is open', async () => {
    ticketData.findById.mockResolvedValue(makeTicket());

    await expect(ticketService.update(42, { priority: 'Urgent' })).rejects.toThrow(ValidationError);
    expect(ticketData.update).not.toHaveBeenCalled();
  });
});

describe('ticketService.assign', () => {
  it('assigns to an existing user and persists the change', async () => {
    ticketData.findById.mockResolvedValue(makeTicket());
    userData.exists.mockResolvedValue(true);
    ticketData.update.mockResolvedValue(makeTicket({ assignedTo: 3 }));

    const result = await ticketService.assign(42, 3);

    expect(ticketData.update).toHaveBeenCalledWith(42, { assignedTo: 3 });
    expect(result.assignedTo).toBe(3);
  });

  it('rejects assignment to a non-existent user', async () => {
    ticketData.findById.mockResolvedValue(makeTicket());
    userData.exists.mockResolvedValue(false);

    await expect(ticketService.assign(42, 999)).rejects.toThrow(ValidationError);
    expect(ticketData.update).not.toHaveBeenCalled();
  });

  it('rejects assignment on a Closed ticket even to a valid user', async () => {
    ticketData.findById.mockResolvedValue(makeTicket({ status: 'Closed' }));
    userData.exists.mockResolvedValue(true);

    await expect(ticketService.assign(42, 3)).rejects.toThrow(ConflictError);
    expect(ticketData.update).not.toHaveBeenCalled();
  });

  it('replaces the previous assignee on reassignment', async () => {
    ticketData.findById.mockResolvedValue(makeTicket({ assignedTo: 2 }));
    userData.exists.mockResolvedValue(true);
    ticketData.update.mockResolvedValue(makeTicket({ assignedTo: 5 }));

    const result = await ticketService.assign(42, 5);

    expect(result.assignedTo).toBe(5);
  });

  it('throws NotFoundError when the ticket does not exist', async () => {
    ticketData.findById.mockResolvedValue(null);

    await expect(ticketService.assign(999, 3)).rejects.toThrow(NotFoundError);
  });
});

describe('ticketService.transitionStatus', () => {
  it('transitions Open -> In_Progress and persists the new status', async () => {
    ticketData.findById.mockResolvedValue(makeTicket({ status: 'Open' }));
    ticketData.update.mockResolvedValue(makeTicket({ status: 'In_Progress' }));

    const result = await ticketService.transitionStatus(42, 'In_Progress');

    expect(ticketData.update).toHaveBeenCalledWith(42, { status: 'In_Progress' });
    expect(result.status).toBe('In_Progress');
  });

  it('rejects the illegal Resolved -> In_Progress transition', async () => {
    ticketData.findById.mockResolvedValue(makeTicket({ status: 'Resolved' }));

    await expect(ticketService.transitionStatus(42, 'In_Progress')).rejects.toThrow(ConflictError);
    expect(ticketData.update).not.toHaveBeenCalled();
  });

  it('rejects any transition attempted on a Closed ticket', async () => {
    ticketData.findById.mockResolvedValue(makeTicket({ status: 'Closed' }));

    await expect(ticketService.transitionStatus(42, 'In_Progress')).rejects.toThrow(ConflictError);
    expect(ticketData.update).not.toHaveBeenCalled();
  });

  it('throws NotFoundError when the ticket does not exist', async () => {
    ticketData.findById.mockResolvedValue(null);

    await expect(ticketService.transitionStatus(999, 'In_Progress')).rejects.toThrow(NotFoundError);
  });
});

describe('ticketService.list', () => {
  it('delegates filters through to the data-access layer unchanged', async () => {
    ticketData.query.mockResolvedValue([makeTicket()]);

    await ticketService.list({ status: 'Open', priority: 'High', q: 'login' });

    expect(ticketData.query).toHaveBeenCalledWith({ status: 'Open', priority: 'High', q: 'login' });
  });
});
