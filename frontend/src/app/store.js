import { configureStore } from '@reduxjs/toolkit';
import ticketReducer from '../features/tickets/ticketSlice.js';
import commentReducer from '../features/comments/commentSlice.js';
import userReducer from '../features/users/userSlice.js';
import uiReducer from '../features/ui/uiSlice.js';

// ---------------------------------------------------------------------------
// Redux store (task 10.5) — Requirement R2.1
// ---------------------------------------------------------------------------
// Composes the app's feature slices via `configureStore`. Per the design's
// "State Management" section, the store is made up of four feature slices,
// each mounted under the key its selectors assume:
//   - ticketSlice   -> state.tickets   (ticket entities + status/error)
//   - commentSlice  -> state.comments  (per-ticket comments + status/error)
//   - userSlice     -> state.users     (seeded users + status/error)
//   - uiSlice       -> state.ui        (filters, search term, selection)
// ---------------------------------------------------------------------------

export const store = configureStore({
  reducer: {
    tickets: ticketReducer,
    comments: commentReducer,
    users: userReducer,
    ui: uiReducer,
  },
});
