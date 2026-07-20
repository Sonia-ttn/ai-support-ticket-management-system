import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';

import TicketDetail from '../../src/features/tickets/TicketDetail.jsx';
import { renderWithProviders, createTestStore } from '../utils/renderWithProviders.jsx';
import { makeTicket, makeUser } from '../utils/fixtures.js';

describe('TicketDetail', () => {
  const store = createTestStore({
    users: {
      items: [
        makeUser({ id: 1, displayName: 'Ada Lovelace' }),
        makeUser({ id: 2, displayName: 'Alan Turing' }),
      ],
      loading: false,
      error: null,
    },
  });

  it('renders title, description, priority, and status', () => {
    const ticket = makeTicket({
      title: 'Login broken',
      description: 'Cannot log in with valid credentials',
      priority: 'High',
      status: 'In_Progress',
    });
    renderWithProviders(<TicketDetail ticket={ticket} />, { store });

    expect(screen.getByText('Login broken')).toBeInTheDocument();
    expect(screen.getByText('Cannot log in with valid credentials')).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
    expect(screen.getByText('In Progress')).toBeInTheDocument();
  });

  it('shows assignee and createdBy as display names, not numeric ids', () => {
    const ticket = makeTicket({ assignedTo: 2, createdBy: 1 });
    renderWithProviders(<TicketDetail ticket={ticket} />, { store });

    expect(screen.getByText('Alan Turing')).toBeInTheDocument();
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
  });

  it('shows "Unassigned" when the ticket has no assignee', () => {
    const ticket = makeTicket({ assignedTo: null });
    renderWithProviders(<TicketDetail ticket={ticket} />, { store });

    expect(screen.getByText('Unassigned')).toBeInTheDocument();
  });

  it('renders nothing when no ticket is provided', () => {
    const { container } = renderWithProviders(<TicketDetail ticket={null} />, { store });
    expect(container).toBeEmptyDOMElement();
  });
});
