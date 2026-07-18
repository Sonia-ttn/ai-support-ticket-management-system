import { describe, it, expect } from 'vitest';
import reducer, {
  setStatusFilter,
  setPriorityFilter,
  setSearch,
  setSelectedTicket,
  clearFilters,
  selectStatusFilter,
  selectPriorityFilter,
  selectSearch,
  selectSelectedTicketId,
  selectTicketQueryArgs,
} from './uiSlice';

const initialState = {
  statusFilter: '',
  priorityFilter: '',
  search: '',
  selectedTicketId: null,
};

describe('uiSlice reducer', () => {
  it('returns the initial state', () => {
    expect(reducer(undefined, { type: '@@INIT' })).toEqual(initialState);
  });

  it('setStatusFilter sets the status filter', () => {
    const next = reducer(initialState, setStatusFilter('Open'));
    expect(next.statusFilter).toBe('Open');
  });

  it('setPriorityFilter sets the priority filter', () => {
    const next = reducer(initialState, setPriorityFilter('High'));
    expect(next.priorityFilter).toBe('High');
  });

  it('setSearch sets the search term', () => {
    const next = reducer(initialState, setSearch('login bug'));
    expect(next.search).toBe('login bug');
  });

  it('setSelectedTicket sets the selected ticket id', () => {
    const next = reducer(initialState, setSelectedTicket(12));
    expect(next.selectedTicketId).toBe(12);
  });

  it('setSelectedTicket can clear the selection with null', () => {
    const populated = { ...initialState, selectedTicketId: 12 };
    const next = reducer(populated, setSelectedTicket(null));
    expect(next.selectedTicketId).toBeNull();
  });

  it('clearFilters resets status/priority/search but keeps selection', () => {
    const populated = {
      statusFilter: 'Open',
      priorityFilter: 'High',
      search: 'crash',
      selectedTicketId: 5,
    };
    const next = reducer(populated, clearFilters());
    expect(next).toEqual({
      statusFilter: '',
      priorityFilter: '',
      search: '',
      selectedTicketId: 5,
    });
  });
});

describe('uiSlice selectors', () => {
  const state = {
    ui: {
      statusFilter: 'In_Progress',
      priorityFilter: 'Critical',
      search: 'timeout',
      selectedTicketId: 7,
    },
  };

  it('selectStatusFilter reads the status filter', () => {
    expect(selectStatusFilter(state)).toBe('In_Progress');
  });

  it('selectPriorityFilter reads the priority filter', () => {
    expect(selectPriorityFilter(state)).toBe('Critical');
  });

  it('selectSearch reads the search term', () => {
    expect(selectSearch(state)).toBe('timeout');
  });

  it('selectSelectedTicketId reads the selected ticket id', () => {
    expect(selectSelectedTicketId(state)).toBe(7);
  });

  it('selectTicketQueryArgs maps filters/search to { status, priority, q }', () => {
    expect(selectTicketQueryArgs(state)).toEqual({
      status: 'In_Progress',
      priority: 'Critical',
      q: 'timeout',
    });
  });
});
