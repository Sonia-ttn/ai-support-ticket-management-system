import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';

vi.mock('../../src/api/endpoints.js', () => ({
  getTickets: vi.fn(),
  getTicketById: vi.fn(),
  getComments: vi.fn(),
  getUsers: vi.fn(),
}));

const { getTickets, getTicketById, getComments, getUsers } = await import(
  '../../src/api/endpoints.js'
);
const { default: App } = await import('../../src/App.jsx');
const { renderWithProviders } = await import('../utils/renderWithProviders.jsx');
const { makeTicket } = await import('../utils/fixtures.js');

// ---------------------------------------------------------------------------
// These tests render the real <App/> route table (the same one used in
// production) to verify each path resolves to the correct page, rather than
// re-testing each page's internal behavior (covered by their own integration
// tests above).
// ---------------------------------------------------------------------------

beforeEach(() => {
  getTickets.mockReset();
  getTicketById.mockReset();
  getComments.mockReset();
  getUsers.mockReset();
  getTickets.mockResolvedValue([]);
  getComments.mockResolvedValue([]);
  getUsers.mockResolvedValue([]);
});

describe('App routing', () => {
  it('renders TicketListPage at "/"', async () => {
    renderWithProviders(<App />, { route: '/' });
    await waitFor(() => expect(screen.getByRole('heading', { name: /tickets/i })).toBeInTheDocument());
  });

  it('renders TicketListPage at "/tickets"', async () => {
    renderWithProviders(<App />, { route: '/tickets' });
    await waitFor(() => expect(screen.getByRole('heading', { name: /tickets/i })).toBeInTheDocument());
  });

  it('renders CreateTicketPage at "/tickets/new"', async () => {
    renderWithProviders(<App />, { route: '/tickets/new' });
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /create ticket/i })).toBeInTheDocument(),
    );
  });

  it('renders TicketDetailPage with the correct id from the route params', async () => {
    getTicketById.mockResolvedValue(makeTicket({ id: 42, title: 'Login broken' }));

    renderWithProviders(<App />, { route: '/tickets/42' });

    await waitFor(() => expect(screen.getByText('Login broken')).toBeInTheDocument());
    expect(getTicketById).toHaveBeenCalledWith(42);
  });
});
