import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';

import CommentList from '../../src/features/comments/CommentList.jsx';
import { renderWithProviders, createTestStore } from '../utils/renderWithProviders.jsx';
import { makeComment, makeUser } from '../utils/fixtures.js';

describe('CommentList — empty state', () => {
  it('renders "No comments yet" when given an empty array', () => {
    renderWithProviders(<CommentList comments={[]} />);
    expect(screen.getByText(/no comments yet/i)).toBeInTheDocument();
  });

  it('renders "No comments yet" when comments is omitted', () => {
    renderWithProviders(<CommentList />);
    expect(screen.getByText(/no comments yet/i)).toBeInTheDocument();
  });
});

describe('CommentList — rendering order', () => {
  it('renders comments in the exact order given, without re-sorting', () => {
    const comments = [
      makeComment({ id: 1, message: 'First comment' }),
      makeComment({ id: 2, message: 'Second comment' }),
      makeComment({ id: 3, message: 'Third comment' }),
    ];
    renderWithProviders(<CommentList comments={comments} />);

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('First comment');
    expect(items[1]).toHaveTextContent('Second comment');
    expect(items[2]).toHaveTextContent('Third comment');
  });
});

describe('CommentList — author display name', () => {
  const store = createTestStore({
    users: { items: [makeUser({ id: 1, displayName: 'Ada Lovelace' })], loading: false, error: null },
  });

  it('shows the author\'s display name instead of a numeric id', () => {
    const comments = [makeComment({ id: 1, createdBy: 1 })];
    renderWithProviders(<CommentList comments={comments} />, { store });

    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
  });

  it('degrades gracefully to "User #<id>" for an author not in the loaded user list', () => {
    const comments = [makeComment({ id: 1, createdBy: 999 })];
    renderWithProviders(<CommentList comments={comments} />, { store });

    expect(screen.getByText('User #999')).toBeInTheDocument();
  });
});
