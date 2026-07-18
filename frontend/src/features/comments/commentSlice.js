import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getComments, addComment as addCommentApi } from '../../api/endpoints.js';

// ---------------------------------------------------------------------------
// commentSlice — comment entities per ticket (Requirements R6.1, R7.1)
// ---------------------------------------------------------------------------
// Holds comments keyed by ticket id plus loading/error status. Comments are
// displayed ordered by `createdAt` ascending: the backend returns them in that
// order (fetchComments) and `addComment` appends the newest returned comment,
// so ascending order is preserved without any client-side sorting.
//
// State shape (mounted under `state.comments`):
//   {
//     byTicketId: { [ticketId]: Comment[] },
//     loading: boolean,
//     error: { code, message } | null,
//   }
// ---------------------------------------------------------------------------

const initialState = {
  byTicketId: {},
  loading: false,
  error: null,
};

// GET /tickets/:id/comments — load all comments for a ticket (ascending order).
export const fetchComments = createAsyncThunk(
  'comments/fetchComments',
  async (ticketId, { rejectWithValue }) => {
    try {
      return await getComments(ticketId);
    } catch (err) {
      // Preserve the `{ error: { code, message } }` body from the API.
      return rejectWithValue(err.response?.data);
    }
  },
);

// POST /tickets/:id/comments — add a comment. The thunk is named `addComment`
// while the imported endpoint is aliased to `addCommentApi` to avoid a clash.
export const addComment = createAsyncThunk(
  'comments/addComment',
  async ({ ticketId, message }, { rejectWithValue }) => {
    try {
      return await addCommentApi(ticketId, message);
    } catch (err) {
      return rejectWithValue(err.response?.data);
    }
  },
);

const commentSlice = createSlice({
  name: 'comments',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // fetchComments -------------------------------------------------------
      .addCase(fetchComments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchComments.fulfilled, (state, action) => {
        state.loading = false;
        state.byTicketId[action.meta.arg] = action.payload;
      })
      .addCase(fetchComments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? { message: action.error.message };
      })
      // addComment ----------------------------------------------------------
      .addCase(addComment.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addComment.fulfilled, (state, action) => {
        state.loading = false;
        const comment = action.payload;
        const { ticketId } = comment;
        if (!state.byTicketId[ticketId]) {
          state.byTicketId[ticketId] = [];
        }
        // Append the newest comment; backend order + append preserves ascending.
        state.byTicketId[ticketId].push(comment);
      })
      .addCase(addComment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? { message: action.error.message };
      });
  },
});

// Selectors — assume the slice is mounted under `state.comments`.
export const selectCommentsByTicket = (state, ticketId) =>
  state.comments.byTicketId[ticketId] || [];
export const selectCommentsLoading = (state) => state.comments.loading;
export const selectCommentsError = (state) => state.comments.error;

export default commentSlice.reducer;
