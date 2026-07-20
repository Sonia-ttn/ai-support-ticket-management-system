import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import StatusTransitionControl from '../../src/features/tickets/StatusTransitionControl.jsx';

// Pure presentational component (no Redux/Router), rendered directly.

describe('StatusTransitionControl — legal targets only', () => {
  it('renders only In_Progress and Cancelled when the status is Open', () => {
    render(<StatusTransitionControl currentStatus="Open" onTransition={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'In Progress' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelled' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Resolved' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Closed' })).not.toBeInTheDocument();
  });

  it('renders only Resolved and Cancelled when the status is In_Progress', () => {
    render(<StatusTransitionControl currentStatus="In_Progress" onTransition={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Resolved' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelled' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'In Progress' })).not.toBeInTheDocument();
  });

  it('renders only Closed when the status is Resolved (no reopen option)', () => {
    render(<StatusTransitionControl currentStatus="Resolved" onTransition={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Closed' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'In Progress' })).not.toBeInTheDocument();
  });
});

describe('StatusTransitionControl — terminal statuses', () => {
  it.each(['Closed', 'Cancelled'])('shows "No further transitions" and no buttons for %s', (status) => {
    render(<StatusTransitionControl currentStatus={status} onTransition={vi.fn()} />);

    expect(screen.getByText(/no further transitions/i)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('StatusTransitionControl — interaction', () => {
  it('clicking a legal transition button calls onTransition with the target status', async () => {
    const user = userEvent.setup();
    const onTransition = vi.fn();
    render(<StatusTransitionControl currentStatus="Open" onTransition={onTransition} />);

    await user.click(screen.getByRole('button', { name: 'In Progress' }));

    expect(onTransition).toHaveBeenCalledWith('In_Progress');
  });
});
