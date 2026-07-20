import { describe, it, expect } from 'vitest';
import reducer, {
  fetchUsers,
  selectUsers,
  selectUsersLoading,
  selectUsersError,
  selectUserById,
  selectUserDisplayName,
} from '../../../src/features/users/userSlice.js';
import { makeUser } from '../../utils/fixtures.js';

const initialState = {
  items: [],
  loading: false,
  error: null,
};

const API_ERROR = { error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' } };

describe('userSlice reducer — fetchUsers', () => {
  it('sets loading and clears error on pending', () => {
    const next = reducer({ ...initialState, error: API_ERROR }, fetchUsers.pending('reqId'));
    expect(next.loading).toBe(true);
    expect(next.error).toBeNull();
  });

  it('populates items on fulfilled', () => {
    const users = [makeUser({ id: 1 }), makeUser({ id: 2, displayName: 'Alan Turing' })];
    const next = reducer(initialState, fetchUsers.fulfilled(users, 'reqId'));
    expect(next.items).toEqual(users);
    expect(next.loading).toBe(false);
  });

  it('stores the error payload on rejected', () => {
    const next = reducer(
      { ...initialState, loading: true },
      fetchUsers.rejected(new Error('x'), 'reqId', undefined, API_ERROR),
    );
    expect(next.loading).toBe(false);
    expect(next.error).toEqual(API_ERROR);
  });
});

describe('userSlice selectors — selectUsers / selectUsersLoading / selectUsersError', () => {
  const users = [makeUser({ id: 1 })];
  const state = { users: { items: users, loading: true, error: API_ERROR } };

  it('selectUsers returns the items list', () => {
    expect(selectUsers(state)).toEqual(users);
  });

  it('selectUsersLoading and selectUsersError read their fields', () => {
    expect(selectUsersLoading(state)).toBe(true);
    expect(selectUsersError(state)).toEqual(API_ERROR);
  });
});

describe('userSlice selectors — selectUserById', () => {
  const state = {
    users: { items: [makeUser({ id: 1 }), makeUser({ id: 2 })], loading: false, error: null },
  };

  it('finds a user by id', () => {
    expect(selectUserById(state, 2)).toEqual(makeUser({ id: 2 }));
  });

  it('returns undefined for an unknown id', () => {
    expect(selectUserById(state, 999)).toBeUndefined();
  });
});

describe('userSlice selectors — selectUserDisplayName (id-to-name display bug fix)', () => {
  const state = {
    users: {
      items: [makeUser({ id: 1, displayName: 'Ada Lovelace' })],
      loading: false,
      error: null,
    },
  };

  it('returns "Unassigned" for a null id', () => {
    expect(selectUserDisplayName(state, null)).toBe('Unassigned');
  });

  it('returns "Unassigned" for an undefined id', () => {
    expect(selectUserDisplayName(state, undefined)).toBe('Unassigned');
  });

  it('returns the matching user\'s display name', () => {
    expect(selectUserDisplayName(state, 1)).toBe('Ada Lovelace');
  });

  it('degrades gracefully to "User #<id>" when the id is not in the loaded list', () => {
    expect(selectUserDisplayName(state, 999)).toBe('User #999');
  });
});
