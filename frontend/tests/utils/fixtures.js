// ---------------------------------------------------------------------------
// Shared test fixtures
// ---------------------------------------------------------------------------
// Small factory functions for the domain objects used across slice,
// component, and integration tests (ticket, comment, user). Centralizing
// these keeps test data consistent and avoids re-declaring the same shape in
// every test file. Callers pass `overrides` (including `id`, when a test
// needs a specific or distinct id).
// ---------------------------------------------------------------------------

/** @returns {object} a default Ticket, merged with any overrides. */
export function makeTicket(overrides = {}) {
  return {
    id: 1,
    title: 'Sample ticket',
    description: 'Sample description',
    priority: 'Medium',
    status: 'Open',
    assignedTo: null,
    createdBy: 1,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

/** @returns {object} a default Comment, merged with any overrides. */
export function makeComment(overrides = {}) {
  return {
    id: 1,
    ticketId: 1,
    message: 'Sample comment',
    createdBy: 1,
    createdAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

/** @returns {object} a default seeded User, merged with any overrides. */
export function makeUser(overrides = {}) {
  return {
    id: 1,
    displayName: 'Ada Lovelace',
    email: 'ada@example.com',
    ...overrides,
  };
}
