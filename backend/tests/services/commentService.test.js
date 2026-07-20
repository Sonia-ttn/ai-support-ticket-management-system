'use strict';

/**
 * Tests for the comment service — creation and retrieval of ticket comments.
 * The data-access layer is spied on (see ticketService.test.js for the
 * rationale); the real validation and state-machine modules are used so the
 * actual business rules are exercised.
 *
 * Priority: High.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const commentData = require('../../src/data/commentData');
const ticketData = require('../../src/data/ticketData');
const commentService = require('../../src/services/commentService');
const { ValidationError, NotFoundError, ConflictError } = require('../../src/shared/errors');

const ACTING_USER_ID = 1;

function makeTicket(overrides = {}) {
  return { id: 42, status: 'Open', ...overrides };
}

beforeEach(() => {
  vi.spyOn(commentData, 'insert');
  vi.spyOn(commentData, 'findByTicket');
  vi.spyOn(ticketData, 'findById');
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('commentService.create', () => {
  it('creates a comment with the acting user as author and a trimmed message', async () => {
    ticketData.findById.mockResolvedValue(makeTicket());
    commentData.insert.mockResolvedValue({
      id: 1,
      ticketId: 42,
      message: 'Investigating now.',
      createdBy: ACTING_USER_ID,
      createdAt: new Date(),
    });

    await commentService.create(42, { message: '  Investigating now.  ' }, ACTING_USER_ID);

    expect(commentData.insert).toHaveBeenCalledWith({
      ticketId: 42,
      message: 'Investigating now.',
      createdBy: ACTING_USER_ID,
    });
  });

  it('rejects a comment on a ticket that does not exist', async () => {
    ticketData.findById.mockResolvedValue(null);

    await expect(
      commentService.create(999, { message: 'hello' }, ACTING_USER_ID),
    ).rejects.toThrow(NotFoundError);
    expect(commentData.insert).not.toHaveBeenCalled();
  });

  it('rejects a comment on a Closed ticket', async () => {
    ticketData.findById.mockResolvedValue(makeTicket({ status: 'Closed' }));

    await expect(
      commentService.create(42, { message: 'hello' }, ACTING_USER_ID),
    ).rejects.toThrow(ConflictError);
    expect(commentData.insert).not.toHaveBeenCalled();
  });

  it('rejects an empty/whitespace-only message', async () => {
    ticketData.findById.mockResolvedValue(makeTicket());

    await expect(
      commentService.create(42, { message: '   ' }, ACTING_USER_ID),
    ).rejects.toThrow(ValidationError);
    expect(commentData.insert).not.toHaveBeenCalled();
  });

  it('checks ticket existence before checking the Closed-ticket guard', async () => {
    // A comment on a non-existent ticket should be a 404, not a 409 — even
    // though a non-existent ticket has no status to check against.
    ticketData.findById.mockResolvedValue(null);

    await expect(
      commentService.create(999, { message: 'hello' }, ACTING_USER_ID),
    ).rejects.toThrow(NotFoundError);
  });
});

describe('commentService.listForTicket', () => {
  it('returns comments in the order provided by the data-access layer', async () => {
    const comments = [
      { id: 1, createdAt: new Date('2024-01-01') },
      { id: 2, createdAt: new Date('2024-01-02') },
    ];
    commentData.findByTicket.mockResolvedValue(comments);

    const result = await commentService.listForTicket(42);

    expect(result).toEqual(comments);
    expect(commentData.findByTicket).toHaveBeenCalledWith(42);
  });
});
