import { describe, it, expect } from 'vitest';
import reducer, {
  fetchComments,
  addComment,
  selectCommentsByTicket,
  selectCommentsError,
} from '../../../src/features/comments/commentSlice.js';
import { makeComment } from '../../utils/fixtures.js';

const initialState = {
  byTicketId: {},
  loading: false,
  error: null,
};

const API_ERROR = { error: { code: 'CONFLICT', message: 'Ticket is closed and cannot be modified' } };

describe('commentSlice reducer — fetchComments', () => {
  it('stores the fetched comments under the requested ticket id, preserving order', () => {
    const comments = [makeComment({ id: 1 }), makeComment({ id: 2 })];
    // The second arg to `.fulfilled` is requestId; the third is the thunk arg
    // (ticketId), which the reducer reads via `action.meta.arg`.
    const next = reducer(initialState, fetchComments.fulfilled(comments, 'reqId', 42));
    expect(next.byTicketId[42]).toEqual(comments);
  });

  it('sets loading and clears error on pending', () => {
    const next = reducer(
      { ...initialState, error: API_ERROR },
      fetchComments.pending('reqId', 42),
    );
    expect(next.loading).toBe(true);
    expect(next.error).toBeNull();
  });

  it('stores the API error body on rejected', () => {
    const next = reducer(
      initialState,
      fetchComments.rejected(new Error('x'), 'reqId', 42, API_ERROR),
    );
    expect(next.error).toEqual(API_ERROR);
  });
});

describe('commentSlice reducer — addComment', () => {
  it('appends the new comment to the existing array for that ticket', () => {
    const existing = [makeComment({ id: 1, ticketId: 42 })];
    const state = { ...initialState, byTicketId: { 42: existing } };
    const newComment = makeComment({ id: 2, ticketId: 42 });

    const next = reducer(state, addComment.fulfilled(newComment, 'reqId', { ticketId: 42, message: 'hi' }));

    expect(next.byTicketId[42]).toEqual([...existing, newComment]);
  });

  it('creates the array for a ticket with no prior comments', () => {
    const newComment = makeComment({ id: 1, ticketId: 42 });
    const next = reducer(
      initialState,
      addComment.fulfilled(newComment, 'reqId', { ticketId: 42, message: 'hi' }),
    );
    expect(next.byTicketId[42]).toEqual([newComment]);
  });

  it('does not affect comments stored under a different ticket id', () => {
    const otherTicketComments = [makeComment({ id: 1, ticketId: 7 })];
    const state = { ...initialState, byTicketId: { 7: otherTicketComments } };
    const newComment = makeComment({ id: 2, ticketId: 42 });

    const next = reducer(
      state,
      addComment.fulfilled(newComment, 'reqId', { ticketId: 42, message: 'hi' }),
    );

    expect(next.byTicketId[7]).toEqual(otherTicketComments);
    expect(next.byTicketId[42]).toEqual([newComment]);
  });

  it('stores the API error body on rejected (e.g. Closed ticket)', () => {
    const next = reducer(
      initialState,
      addComment.rejected(new Error('x'), 'reqId', { ticketId: 42, message: 'hi' }, API_ERROR),
    );
    expect(next.error).toEqual(API_ERROR);
  });
});

describe('commentSlice selectors', () => {
  const comments = [makeComment({ id: 1 }), makeComment({ id: 2 })];
  const state = {
    comments: {
      byTicketId: { 42: comments },
      loading: false,
      error: API_ERROR,
    },
  };

  it('selectCommentsByTicket returns the comments for a known ticket', () => {
    expect(selectCommentsByTicket(state, 42)).toEqual(comments);
  });

  it('selectCommentsByTicket returns an empty array for an unknown ticket', () => {
    expect(selectCommentsByTicket(state, 999)).toEqual([]);
  });

  it('selectCommentsError reads the error field', () => {
    expect(selectCommentsError(state)).toEqual(API_ERROR);
  });
});
