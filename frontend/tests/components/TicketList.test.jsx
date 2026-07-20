import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import TicketList from '../../src/features/tickets/TicketList.jsx';
import {
  renderWithProviders,
  renderRoutesWithProviders,
  createTestStore,
} from '../utils/renderWithProviders.jsx';
import { makeTicket, makeUser } from '../utils/fixtures.js';

describe('TicketList — empty state', () => {
  it('renders "No tickets" when given an empty list', () => {
    renderWithProviders(<TicketList tickets={[]} />);
    expect(screen.getByText(/no tickets/i)).toBeInTheDocument();
  });

  it('renders "No tickets" when tickets is omitted', () => {
    renderWithProviders(<TicketList />);
    expect(screen.getByText(/no tickets/i)).toBeInTheDocument();
  });
});

describe('TicketList — rendering rows', () => {
  const store = createTestStore({
    users: { items: [makeUser({ id: 1, displayName: 'Ada Lovelace' })], loading: false, error: null },
  });

  it('renders one row per ticket with id, title, and badges', () => {
    const tickets = [
      makeTicket({ id: 1, title: 'Login broken', priority: 'High', status: 'Open' }),
      makeTicket({ id: 2, title: 'Typo on homepage', priority: 'Low', status: 'Closed' }),
    ];
    renderWithProviders(<TicketList tickets={tickets} />, { store });

    expect(screen.getByText('Login broken')).toBeInTheDocument();
    expect(screen.getByText('Typo on homepage')).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
    expect(screen.getByText('Closed')).toBeInTheDocument();
  });

  it('shows the assignee display name instead of a numeric id', () => {
    const tickets = [makeTicket({ id: 1, assignedTo: 1 })];
    renderWithProviders(<TicketList tickets={tickets} />, { store });

    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.queryByText('1', { selector: '.ticket-list-item__assignee' })).not.toBeInTheDocument();
  });

  it('shows "Unassigned" for a ticket with no assignee', () => {
    const tickets = [makeTicket({ id: 1, assignedTo: null })];
    renderWithProviders(<TicketList tickets={tickets} />, { store });

    expect(screen.getByText('Unassigned')).toBeInTheDocument();
  });
});

describe('TicketList — navigation', () => {
  it('clicking a row navigates to /tickets/:id', async () => {
    const user = userEvent.setup();
    const tickets = [makeTicket({ id: 42, title: 'Login broken' })];

    renderRoutesWithProviders(
      {
        '/tickets': <TicketList tickets={tickets} />,
        '/tickets/:id': <p>Ticket detail page</p>,
      },
      { route: '/tickets' },
    );

    await user.click(screen.getByText('Login broken'));

    expect(screen.getByText('Ticket detail page')).toBeInTheDocument();
  });

  it('pressing Enter on a focused row navigates to /tickets/:id', async () => {
    const user = userEvent.setup();
    const tickets = [makeTicket({ id: 42, title: 'Login broken' })];

    renderRoutesWithProviders(
      {
        '/tickets': <TicketList tickets={tickets} />,
        '/tickets/:id': <p>Ticket detail page</p>,
      },
      { route: '/tickets' },
    );

    screen.getByRole('button').focus();
    await user.keyboard('{Enter}');

    expect(screen.getByText('Ticket detail page')).toBeInTheDocument();
  });
});
