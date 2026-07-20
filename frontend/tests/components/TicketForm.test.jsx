import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import TicketForm from '../../src/features/tickets/TicketForm.jsx';

// TicketForm is fully props-driven (no Redux/Router hooks), so it can be
// rendered directly without providers.

describe('TicketForm — validation', () => {
  it('disables submit and shows no errors before any field is touched', () => {
    render(<TicketForm onSubmit={vi.fn()} />);
    expect(screen.getByRole('button', { name: /save/i })).toBeDisabled();
    expect(screen.queryByText(/title is required/i)).not.toBeInTheDocument();
  });

  it('shows a title error after blurring an empty title field', async () => {
    const user = userEvent.setup();
    render(<TicketForm onSubmit={vi.fn()} />);

    await user.click(screen.getByLabelText(/title/i));
    await user.tab();

    expect(screen.getByText(/title is required/i)).toBeInTheDocument();
  });

  it('shows a description error after blurring an empty description field', async () => {
    const user = userEvent.setup();
    render(<TicketForm onSubmit={vi.fn()} />);

    await user.click(screen.getByLabelText(/description/i));
    await user.tab();

    expect(screen.getByText(/description is required/i)).toBeInTheDocument();
  });

  it('shows a priority error after blurring with priority unset', async () => {
    const user = userEvent.setup();
    render(<TicketForm onSubmit={vi.fn()} />);

    await user.click(screen.getByLabelText(/priority/i));
    await user.tab();

    expect(screen.getByText(/priority is required/i)).toBeInTheDocument();
  });

  it('enables submit and calls onSubmit with trimmed values once all fields are valid', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<TicketForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/title/i), '  Login broken  ');
    await user.type(screen.getByLabelText(/description/i), '  Cannot log in  ');
    await user.selectOptions(screen.getByLabelText(/priority/i), 'High');

    const submitButton = screen.getByRole('button', { name: /save/i });
    expect(submitButton).toBeEnabled();

    await user.click(submitButton);

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Login broken',
      description: 'Cannot log in',
      priority: 'High',
      assignedTo: null,
    });
  });
});

describe('TicketForm — disabled / in-flight state (duplicate-submission regression)', () => {
  it('disables all fields and the submit button when disabled=true', () => {
    render(
      <TicketForm
        onSubmit={vi.fn()}
        disabled
        initialValues={{ title: 'x', description: 'y', priority: 'Low' }}
      />,
    );

    expect(screen.getByLabelText(/title/i)).toBeDisabled();
    expect(screen.getByLabelText(/description/i)).toBeDisabled();
    expect(screen.getByLabelText(/priority/i)).toBeDisabled();
    expect(screen.getByRole('button', { name: /save/i })).toBeDisabled();
  });

  it('renders the custom submitLabel (e.g. "Creating…") while submitting', () => {
    render(<TicketForm onSubmit={vi.fn()} submitLabel="Creating…" disabled />);
    expect(screen.getByRole('button', { name: 'Creating…' })).toBeInTheDocument();
  });
});

describe('TicketForm — server error toast', () => {
  it('shows the server error message when serverError is set', () => {
    render(
      <TicketForm
        onSubmit={vi.fn()}
        serverError={{ error: { message: 'title is required' } }}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('title is required');
  });

  it('auto-dismisses the server error message after ~2.5s', async () => {
    vi.useFakeTimers();
    try {
      render(
        <TicketForm
          onSubmit={vi.fn()}
          serverError={{ error: { message: 'Something went wrong' } }}
        />,
      );
      expect(screen.getByRole('alert')).toBeInTheDocument();

      // Use the async variant so pending microtasks/effects flush along with
      // the timer advance (waitFor's own polling relies on real timers, which
      // would deadlock while fake timers are active).
      await vi.advanceTimersByTimeAsync(2500);

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('TicketForm — remount with new initialValues (stale-data regression)', () => {
  it('reflects the new initialValues when remounted with a different key', () => {
    const { rerender } = render(
      <TicketForm
        key="ticket-1"
        onSubmit={vi.fn()}
        initialValues={{ title: 'Ticket A', description: 'Desc A', priority: 'Low' }}
      />,
    );
    expect(screen.getByLabelText(/title/i)).toHaveValue('Ticket A');

    // Simulate switching to a different ticket: a new `key` forces React to
    // unmount the old form instance and mount a fresh one with new initial
    // values, rather than reusing state from the previous ticket.
    rerender(
      <TicketForm
        key="ticket-2"
        onSubmit={vi.fn()}
        initialValues={{ title: 'Ticket B', description: 'Desc B', priority: 'High' }}
      />,
    );

    expect(screen.getByLabelText(/title/i)).toHaveValue('Ticket B');
  });
});
