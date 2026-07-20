import { describe, it, expect } from 'vitest';
import reducer, {
  setStatusFilter,
  setPriorityFilter,
  setSearchTerm,
  setSelectedTicketId,
  clearFilters,
  selectStatusFilter,
  selectPriorityFilter,
  selectSearchTerm,
  selectSelectedTicketId,
  selectFilters,
} from '../../../src/features/ui/uiSlice.js';

const initialState = {
  statusFilter: '',
  priorityFilter: '',
  searchTerm: '',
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

  it('setSearchTerm sets the search term', () => {
    const next = reducer(initialState, setSearchTerm('login bug'));
    expect(next.searchTerm).toBe('login bug');
  });

  it('setSelectedTicketId sets the selected ticket id', () => {
    const next = reducer(initialState, setSelectedTicketId(12));
    expect(next.selectedTicketId).toBe(12);
  });

  it('setSelectedTicketId can clear the selection with null', () => {
    const populated = { ...initialState, selectedTicketId: 12 };
    const next = reducer(populated, setSelectedTicketId(null));
    expect(next.selectedTicketId).toBeNull();
  });

  it('clearFilters resets status/priority/search but keeps the selection', () => {
    const populated = {
      statusFilter: 'Open',
      priorityFilter: 'High',
      searchTerm: 'crash',
      selectedTicketId: 5,
    };
    const next = reducer(populated, clearFilters());
    expect(next).toEqual({
      statusFilter: '',
      priorityFilter: '',
      searchTerm: '',
      selectedTicketId: 5,
    });
  });
});

describe('uiSlice selectors', () => {
  const state = {
    ui: {
      statusFilter: 'In_Progress',
      priorityFilter: 'Critical',
      searchTerm: 'timeout',
      selectedTicketId: 7,
    },
  };

  it('selectStatusFilter reads the status filter', () => {
    expect(selectStatusFilter(state)).toBe('In_Progress');
  });

  it('selectPriorityFilter reads the priority filter', () => {
    expect(selectPriorityFilter(state)).toBe('Critical');
  });

  it('selectSearchTerm reads the search term', () => {
    expect(selectSearchTerm(state)).toBe('timeout');
  });

  it('selectSelectedTicketId reads the selected ticket id', () => {
    expect(selectSelectedTicketId(state)).toBe(7);
  });

  it('selectFilters maps statusFilter/priorityFilter/searchTerm to { status, priority, q }', () => {
    expect(selectFilters(state)).toEqual({
      status: 'In_Progress',
      priority: 'Critical',
      q: 'timeout',
    });
  });

  it('selectFilters omits empty filter values (maps them to undefined)', () => {
    const emptyState = {
      ui: { statusFilter: '', priorityFilter: '', searchTerm: '', selectedTicketId: null },
    };
    expect(selectFilters(emptyState)).toEqual({
      status: undefined,
      priority: undefined,
      q: undefined,
    });
  });
});
