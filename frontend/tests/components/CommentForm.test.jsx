import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import CommentForm from '../../src/features/comments/CommentForm.jsx';

describe('CommentForm — validation', () => {
  it('disables submit when the message is empty', () => {
    render(<CommentForm onSubmit={vi.fn()} />);
    expect(screen.getByRole('button', { name: /add comment/i })).toBeDisabled();
  });

  it('disables submit when the message is whitespace-only', async () => {
    const user = userEvent.setup();
    render(<CommentForm onSubmit={vi.fn()} />);

    await user.type(screen.getByLabelText(/add a comment/i), '   ');

    expect(screen.getByRole('button', { name: /add comment/i })).toBeDisabled();
  });

  it('enables submit once a non-empty message is entered', async () => {
    const user = userEvent.setup();
    render(<CommentForm onSubmit={vi.fn()} />);

    await user.type(screen.getByLabelText(/add a comment/i), 'Investigating now.');

    expect(screen.getByRole('button', { name: /add comment/i })).toBeEnabled();
  });
});

describe('CommentForm — submit workflow', () => {
  it('calls onSubmit with the trimmed message and clears the input on success', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<CommentForm onSubmit={onSubmit} />);

    const textarea = screen.getByLabelText(/add a comment/i);
    await user.type(textarea, '  Looking into this.  ');
    await user.click(screen.getByRole('button', { name: /add comment/i }));

    expect(onSubmit).toHaveBeenCalledWith('Looking into this.');
    await waitFor(() => expect(textarea).toHaveValue(''));
  });
});

describe('CommentForm — disabled when the ticket is Closed', () => {
  it('disables the textarea and button and shows the "Ticket is closed" note', () => {
    render(<CommentForm onSubmit={vi.fn()} disabled />);

    expect(screen.getByLabelText(/add a comment/i)).toBeDisabled();
    expect(screen.getByRole('button', { name: /add comment/i })).toBeDisabled();
    expect(screen.getByText(/ticket is closed/i)).toBeInTheDocument();
  });
});

describe('CommentForm — in-flight submit (duplicate-submission regression)', () => {
  it('disables the control and shows "Posting…" while the submit promise is pending', async () => {
    const user = userEvent.setup();
    let resolveSubmit;
    const onSubmit = vi.fn(() => new Promise((resolve) => { resolveSubmit = resolve; }));

    render(<CommentForm onSubmit={onSubmit} />);
    await user.type(screen.getByLabelText(/add a comment/i), 'Hello');
    await user.click(screen.getByRole('button', { name: /add comment/i }));

    expect(screen.getByRole('button', { name: /posting/i })).toBeDisabled();
    expect(screen.getByLabelText(/add a comment/i)).toBeDisabled();

    resolveSubmit();
    await waitFor(() => expect(screen.getByRole('button', { name: /add comment/i })).toBeInTheDocument());
  });

  it('only calls onSubmit once for a single click even if clicked again before it resolves', async () => {
    const user = userEvent.setup();
    let resolveSubmit;
    const onSubmit = vi.fn(() => new Promise((resolve) => { resolveSubmit = resolve; }));

    render(<CommentForm onSubmit={onSubmit} />);
    await user.type(screen.getByLabelText(/add a comment/i), 'Hello');

    const button = screen.getByRole('button', { name: /add comment/i });
    await user.click(button);
    // The button is now disabled ("Posting…"); a further click is a no-op
    // because the control itself is disabled — this is what we assert.
    await user.click(button);

    expect(onSubmit).toHaveBeenCalledTimes(1);
    resolveSubmit();
  });
});
