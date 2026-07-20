import { describe, it, expect } from 'vitest';
import reducer, {
  fetchTickets,
  fetchTicketById,
  createTicket,
  updateTicket,
  assignTicket,
  transitionStatus,
  clearCurrent,
  clearError,
  selectTickets,
  selectCurrentTicket,
  selectTicketById,
  selectTicketsLoading,
  selectTicketsError,
} from '../../../src/features/tickets/ticketSlice.js';
import { makeTicket } from '../../utils/fixtures.js';

// ---------------------------------------------------------------------------
// These tests exercise the slice's reducer logic directly by dispatching the
// pending/fulfilled/rejected action objects that each createAsyncThunk
// generates (e.g. `fetchTickets.fulfilled(payload, requestId, arg)`). This
// keeps the tests focused on state updates without needing to mock the
// underlying Axios/endpoints layer (covered separately in endpoints tests).
// ---------------------------------------------------------------------------

const initialState = {
  items: [],
  current: null,
  loading: false,
  error: null,
};

const API_ERROR = { error: { code: 'VALIDATION_ERROR', message: 'title is required' } };

describe('ticketSlice reducer — fetchTickets', () => {
  it('sets loading and clears error on pending', () => {
    const next = reducer(
      { ...initialState, error: API_ERROR },
      fetchTickets.pending('reqId', {}),
    );
    expect(next.loading).toBe(true);
    expect(next.error).toBeNull();
  });

  it('replaces items on fulfilled', () => {
    const tickets = [makeTicket({ id: 1 }), makeTicket({ id: 2 })];
    const next = reducer(initialState, fetchTickets.fulfilled(tickets, 'reqId', {}));
    expect(next.items).toEqual(tickets);
    expect(next.loading).toBe(false);
  });

  it('stores the API error body on rejected', () => {
    const next = reducer(
      { ...initialState, loading: true },
      fetchTickets.rejected(new Error('Network Error'), 'reqId', {}, API_ERROR),
    );
    expect(next.loading).toBe(false);
    expect(next.error).toEqual(API_ERROR);
  });

  it('falls back to action.error.message when no API error body is present', () => {
    const next = reducer(
      initialState,
      fetchTickets.rejected(new Error('Network Error'), 'reqId', {}, undefined),
    );
    expect(next.error).toEqual({ message: 'Network Error' });
  });
});

describe('ticketSlice reducer — fetchTicketById', () => {
  it('sets current on fulfilled', () => {
    const ticket = makeTicket({ id: 5 });
    const next = reducer(initialState, fetchTicketById.fulfilled(ticket, 'reqId', 5));
    expect(next.current).toEqual(ticket);
  });

  it('sets loading/error on pending/rejected', () => {
    const pendingState = reducer(initialState, fetchTicketById.pending('reqId', 5));
    expect(pendingState.loading).toBe(true);

    const rejectedState = reducer(
      pendingState,
      fetchTicketById.rejected(new Error('x'), 'reqId', 5, API_ERROR),
    );
    expect(rejectedState.loading).toBe(false);
    expect(rejectedState.error).toEqual(API_ERROR);
  });
});

describe('ticketSlice reducer — createTicket / updateTicket / assignTicket / transitionStatus (upsert)', () => {
  it('createTicket.fulfilled adds a new ticket to items', () => {
    const created = makeTicket({ id: 9 });
    const next = reducer(initialState, createTicket.fulfilled(created, 'reqId', {}));
    expect(next.items).toEqual([created]);
  });

  it('updateTicket.fulfilled updates the matching ticket in items without duplicating it', () => {
    const original = makeTicket({ id: 1, title: 'Old title' });
    const updated = makeTicket({ id: 1, title: 'New title' });
    const state = { ...initialState, items: [original] };

    const next = reducer(state, updateTicket.fulfilled(updated, 'reqId', {}));

    expect(next.items).toHaveLength(1);
    expect(next.items[0].title).toBe('New title');
  });

  it('updateTicket.fulfilled also updates `current` when it is the same ticket', () => {
    const original = makeTicket({ id: 1, title: 'Old title' });
    const updated = makeTicket({ id: 1, title: 'New title' });
    const state = { ...initialState, items: [original], current: original };

    const next = reducer(state, updateTicket.fulfilled(updated, 'reqId', {}));

    expect(next.current.title).toBe('New title');
  });

  it('updateTicket.fulfilled does not touch `current` when it refers to a different ticket', () => {
    const other = makeTicket({ id: 2, title: 'Other ticket' });
    const updated = makeTicket({ id: 1, title: 'New title' });
    const state = { ...initialState, items: [makeTicket({ id: 1 })], current: other };

    const next = reducer(state, updateTicket.fulfilled(updated, 'reqId', {}));

    expect(next.current).toEqual(other);
  });

  it('assignTicket.fulfilled updates the assignee on the matching ticket', () => {
    const original = makeTicket({ id: 1, assignedTo: null });
    const reassigned = makeTicket({ id: 1, assignedTo: 3 });
    const state = { ...initialState, items: [original] };

    const next = reducer(state, assignTicket.fulfilled(reassigned, 'reqId', {}));

    expect(next.items[0].assignedTo).toBe(3);
  });

  it('transitionStatus.fulfilled updates the status on the matching ticket', () => {
    const original = makeTicket({ id: 1, status: 'Open' });
    const transitioned = makeTicket({ id: 1, status: 'In_Progress' });
    const state = { ...initialState, items: [original], current: original };

    const next = reducer(state, transitionStatus.fulfilled(transitioned, 'reqId', {}));

    expect(next.items[0].status).toBe('In_Progress');
    expect(next.current.status).toBe('In_Progress');
  });
});

describe('ticketSlice reducer — clearCurrent / clearError (bug-fix regressions)', () => {
  it('clearCurrent resets current to null without touching items', () => {
    const state = { ...initialState, items: [makeTicket({ id: 1 })], current: makeTicket({ id: 1 }) };
    const next = reducer(state, clearCurrent());
    expect(next.current).toBeNull();
    expect(next.items).toHaveLength(1);
  });

  it('clearError resets error to null', () => {
    const state = { ...initialState, error: API_ERROR };
    const next = reducer(state, clearError());
    expect(next.error).toBeNull();
  });
});

describe('ticketSlice selectors', () => {
  const ticketA = makeTicket({ id: 1 });
  const ticketB = makeTicket({ id: 2 });
  const state = {
    tickets: {
      items: [ticketA, ticketB],
      current: ticketB,
      loading: true,
      error: API_ERROR,
    },
  };

  it('selectTickets returns the items list', () => {
    expect(selectTickets(state)).toEqual([ticketA, ticketB]);
  });

  it('selectCurrentTicket returns the current ticket', () => {
    expect(selectCurrentTicket(state)).toEqual(ticketB);
  });

  it('selectTicketById finds a ticket by id or returns null', () => {
    expect(selectTicketById(state, 1)).toEqual(ticketA);
    expect(selectTicketById(state, 999)).toBeNull();
  });

  it('selectTicketsLoading and selectTicketsError read their fields', () => {
    expect(selectTicketsLoading(state)).toBe(true);
    expect(selectTicketsError(state)).toEqual(API_ERROR);
  });
});
