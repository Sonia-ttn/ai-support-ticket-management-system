import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import TicketFilters from '../../src/features/tickets/TicketFilters.jsx';
import { renderWithProviders, createTestStore } from '../utils/renderWithProviders.jsx';
import { selectStatusFilter, selectPriorityFilter, selectSearchTerm } from '../../src/features/ui/uiSlice.js';

describe('TicketFilters', () => {
  it('reflects the current filter/search values from the store', () => {
    const store = createTestStore({
      ui: { statusFilter: 'Open', priorityFilter: 'High', searchTerm: 'login', selectedTicketId: null },
    });
    renderWithProviders(<TicketFilters />, { store });

    expect(screen.getByLabelText(/status/i)).toHaveValue('Open');
    expect(screen.getByLabelText(/priority/i)).toHaveValue('High');
    expect(screen.getByLabelText(/search/i)).toHaveValue('login');
  });

  it('dispatches setStatusFilter when the status dropdown changes', async () => {
    const user = userEvent.setup();
    const { store } = renderWithProviders(<TicketFilters />);

    await user.selectOptions(screen.getByLabelText(/status/i), 'Resolved');

    expect(selectStatusFilter(store.getState())).toBe('Resolved');
  });

  it('dispatches setPriorityFilter when the priority dropdown changes', async () => {
    const user = userEvent.setup();
    const { store } = renderWithProviders(<TicketFilters />);

    await user.selectOptions(screen.getByLabelText(/priority/i), 'Critical');

    expect(selectPriorityFilter(store.getState())).toBe('Critical');
  });

  it('dispatches setSearchTerm as the user types in the search box', async () => {
    const user = userEvent.setup();
    const { store } = renderWithProviders(<TicketFilters />);

    await user.type(screen.getByLabelText(/search/i), 'timeout');

    expect(selectSearchTerm(store.getState())).toBe('timeout');
  });

  it('clicking Clear resets status, priority, and search', async () => {
    const user = userEvent.setup();
    const store = createTestStore({
      ui: { statusFilter: 'Open', priorityFilter: 'High', searchTerm: 'login', selectedTicketId: null },
    });
    renderWithProviders(<TicketFilters />, { store });

    await user.click(screen.getByRole('button', { name: /clear/i }));

    const state = store.getState();
    expect(selectStatusFilter(state)).toBe('');
    expect(selectPriorityFilter(state)).toBe('');
    expect(selectSearchTerm(state)).toBe('');
  });
});
