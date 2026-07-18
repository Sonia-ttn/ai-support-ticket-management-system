import { createSlice } from '@reduxjs/toolkit';

// ---------------------------------------------------------------------------
// uiSlice — client-only UI state (Requirements R2.3, R2.4)
// ---------------------------------------------------------------------------
// Holds ephemeral, browser-side UI state that drives ticket list querying:
//   - statusFilter    : active status filter ('' = no filter)     (R2.3)
//   - priorityFilter  : active priority filter ('' = no filter)   (R2.3)
//   - searchTerm      : keyword search term ('' = no search)      (R2.4)
//   - selectedTicketId: detail-view selection (null = none)
//
// This state is NOT persisted server-side. It is mounted under `state.ui`.
// ---------------------------------------------------------------------------

const initialState = {
  statusFilter: '',
  priorityFilter: '',
  searchTerm: '',
  selectedTicketId: null,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setStatusFilter(state, action) {
      state.statusFilter = action.payload;
    },
    setPriorityFilter(state, action) {
      state.priorityFilter = action.payload;
    },
    setSearchTerm(state, action) {
      state.searchTerm = action.payload;
    },
    setSelectedTicketId(state, action) {
      state.selectedTicketId = action.payload;
    },
    clearFilters(state) {
      state.statusFilter = '';
      state.priorityFilter = '';
      state.searchTerm = '';
    },
  },
});

export const {
  setStatusFilter,
  setPriorityFilter,
  setSearchTerm,
  setSelectedTicketId,
  clearFilters,
} = uiSlice.actions;

// Selectors — assume the slice is mounted under `state.ui`.
export const selectStatusFilter = (state) => state.ui.statusFilter;
export const selectPriorityFilter = (state) => state.ui.priorityFilter;
export const selectSearchTerm = (state) => state.ui.searchTerm;
export const selectSelectedTicketId = (state) => state.ui.selectedTicketId;

// Derives the API query shape used by the fetchTickets thunk / getTickets
// endpoint. Empty filter values are omitted (mapped to `undefined`) so they
// are not sent as query params (R2.3, R2.4).
export const selectFilters = (state) => ({
  status: state.ui.statusFilter || undefined,
  priority: state.ui.priorityFilter || undefined,
  q: state.ui.searchTerm || undefined,
});

export default uiSlice.reducer;
