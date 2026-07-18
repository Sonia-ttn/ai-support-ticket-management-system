import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getUsers } from '../../api/endpoints.js';

// ---------------------------------------------------------------------------
// userSlice — seeded users list for the assignee dropdown (Requirement R3.1)
// ---------------------------------------------------------------------------
// Holds the list of pre-seeded users fetched from `GET /api/users`. Users are
// managed outside the app (no user CRUD), so this slice is read-only: it only
// loads the list via the `fetchUsers` thunk. The slice is mounted under
// `state.users`.
//
// State shape:
//   - items   : User[]                 (the seeded users)
//   - loading : boolean                (true while the request is in flight)
//   - error   : { code, message }|null (standard API error body on failure)
// ---------------------------------------------------------------------------

/**
 * fetchUsers — loads the seeded users via `getUsers()`.
 *
 * On failure we preserve the standard API error body (`{ error: { code,
 * message } }`) by returning `err.response?.data` through `rejectWithValue`,
 * so `extraReducers` can store it as the slice's `error`.
 */
export const fetchUsers = createAsyncThunk(
  'users/fetchUsers',
  async (_arg, { rejectWithValue }) => {
    try {
      return await getUsers();
    } catch (err) {
      return rejectWithValue(err.response?.data);
    }
  },
);

const initialState = {
  items: [],
  loading: false,
  error: null,
};

const userSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

// Selectors — assume the slice is mounted under `state.users`.
export const selectUsers = (state) => state.users.items;
export const selectUsersLoading = (state) => state.users.loading;
export const selectUsersError = (state) => state.users.error;

/**
 * selectUserById — look up a seeded user by id.
 * @returns {{ id: number, displayName: string, email: string } | undefined}
 */
export const selectUserById = (state, userId) =>
  state.users.items.find((user) => user.id === userId);

/**
 * selectUserDisplayName — resolve a user id to its display name for read-only
 * display. Falls back to "User #<id>" when the user isn't loaded yet, and to
 * "Unassigned" for a null/undefined id.
 * @returns {string}
 */
export const selectUserDisplayName = (state, userId) => {
  if (userId == null) return 'Unassigned';
  const user = state.users.items.find((u) => u.id === userId);
  return user ? user.displayName : `User #${userId}`;
};

export default userSlice.reducer;
