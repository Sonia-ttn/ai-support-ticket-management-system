import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  getTickets,
  getTicketById,
  createTicket as createTicketApi,
  updateTicket as updateTicketApi,
  assignTicket as assignTicketApi,
  transitionStatus as transitionStatusApi,
} from '../../api/endpoints.js';

// ---------------------------------------------------------------------------
// ticketSlice — ticket entities + loading/error status
// (Requirements R1.1, R2.1-R2.4, R3.1, R3.4, R4.1-R4.5, R5.1)
// ---------------------------------------------------------------------------
// Holds the ticket list, the currently-viewed ticket, and loading/error
// status. Async data flows through `createAsyncThunk` thunks that wrap the
// endpoint functions in `../../api/endpoints.js`; each thunk dispatches
// pending/fulfilled/rejected actions handled below in `extraReducers`.
//
// On failure, thunks preserve the standard API error body
// (`{ error: { code, message } }`) via `rejectWithValue(err.response?.data)`.
//
// State shape (mounted under `state.tickets`):
//   {
//     items:   Ticket[],                 // the ticket list (fetchTickets)
//     current: Ticket | null,            // the detail-view ticket (fetchTicketById)
//     loading: boolean,                  // true while a request is in flight
//     error:   { code, message } | null, // standard API error body on failure
//   }
// ---------------------------------------------------------------------------

const initialState = {
  items: [],
  current: null,
  loading: false,
  error: null,
};

// GET /tickets — list tickets, optionally filtered by status/priority/keyword.
export const fetchTickets = createAsyncThunk(
  'tickets/fetchTickets',
  async ({ status, priority, q } = {}, { rejectWithValue }) => {
    try {
      return await getTickets({ status, priority, q });
    } catch (err) {
      return rejectWithValue(err.response?.data);
    }
  },
);

// GET /tickets/:id — fetch a single ticket (with its comments).
export const fetchTicketById = createAsyncThunk(
  'tickets/fetchTicketById',
  async (id, { rejectWithValue }) => {
    try {
      return await getTicketById(id);
    } catch (err) {
      return rejectWithValue(err.response?.data);
    }
  },
);

// POST /tickets — create a new ticket.
export const createTicket = createAsyncThunk(
  'tickets/createTicket',
  async ({ title, description, priority, assignedTo }, { rejectWithValue }) => {
    try {
      return await createTicketApi({ title, description, priority, assignedTo });
    } catch (err) {
      return rejectWithValue(err.response?.data);
    }
  },
);

// PATCH /tickets/:id — edit title/description/priority.
export const updateTicket = createAsyncThunk(
  'tickets/updateTicket',
  async ({ id, changes }, { rejectWithValue }) => {
    try {
      return await updateTicketApi(id, changes);
    } catch (err) {
      return rejectWithValue(err.response?.data);
    }
  },
);

// PATCH /tickets/:id/assignee — assign or reassign the ticket.
export const assignTicket = createAsyncThunk(
  'tickets/assignTicket',
  async ({ id, assignedTo }, { rejectWithValue }) => {
    try {
      return await assignTicketApi(id, assignedTo);
    } catch (err) {
      return rejectWithValue(err.response?.data);
    }
  },
);

// PATCH /tickets/:id/status — transition the ticket status.
export const transitionStatus = createAsyncThunk(
  'tickets/transitionStatus',
  async ({ id, status }, { rejectWithValue }) => {
    try {
      return await transitionStatusApi(id, status);
    } catch (err) {
      return rejectWithValue(err.response?.data);
    }
  },
);

/**
 * Merge an updated ticket returned from the API into both the `items` list and
 * `current` (when it refers to the same ticket). Shared by the create/update/
 * assign/transition fulfilled handlers so entity updates stay consistent.
 */
function upsertTicket(state, ticket) {
  if (!ticket) return;
  const index = state.items.findIndex((t) => t.id === ticket.id);
  if (index === -1) {
    state.items.push(ticket);
  } else {
    state.items[index] = ticket;
  }
  if (state.current && state.current.id === ticket.id) {
    state.current = ticket;
  }
}

const ticketSlice = createSlice({
  name: 'tickets',
  initialState,
  reducers: {
    // Clear the currently-viewed ticket so a detail view never shows stale data
    // from a previously-opened ticket while the new one is loading (BUG 1).
    clearCurrent(state) {
      state.current = null;
    },
    // Clear the shared error so stale errors don't appear on unrelated pages
    // after navigation (BUG 3). Genuine errors are set again by rejected thunks.
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchTickets — replace the list ------------------------------------
      .addCase(fetchTickets.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTickets.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchTickets.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? { message: action.error.message };
      })
      // fetchTicketById — set current --------------------------------------
      .addCase(fetchTicketById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTicketById.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
      })
      .addCase(fetchTicketById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? { message: action.error.message };
      })
      // createTicket — add to list -----------------------------------------
      .addCase(createTicket.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createTicket.fulfilled, (state, action) => {
        state.loading = false;
        upsertTicket(state, action.payload);
      })
      .addCase(createTicket.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? { message: action.error.message };
      })
      // updateTicket — update entity ---------------------------------------
      .addCase(updateTicket.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateTicket.fulfilled, (state, action) => {
        state.loading = false;
        upsertTicket(state, action.payload);
      })
      .addCase(updateTicket.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? { message: action.error.message };
      })
      // assignTicket — update entity ---------------------------------------
      .addCase(assignTicket.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(assignTicket.fulfilled, (state, action) => {
        state.loading = false;
        upsertTicket(state, action.payload);
      })
      .addCase(assignTicket.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? { message: action.error.message };
      })
      // transitionStatus — update entity -----------------------------------
      .addCase(transitionStatus.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(transitionStatus.fulfilled, (state, action) => {
        state.loading = false;
        upsertTicket(state, action.payload);
      })
      .addCase(transitionStatus.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? { message: action.error.message };
      });
  },
});

export const { clearCurrent, clearError } = ticketSlice.actions;

// Selectors — assume the slice is mounted under `state.tickets`.
export const selectTickets = (state) => state.tickets.items;
export const selectCurrentTicket = (state) => state.tickets.current;
export const selectTicketById = (state, id) =>
  state.tickets.items.find((t) => t.id === id) ?? null;
export const selectTicketsLoading = (state) => state.tickets.loading;
export const selectTicketsError = (state) => state.tickets.error;

export default ticketSlice.reducer;
