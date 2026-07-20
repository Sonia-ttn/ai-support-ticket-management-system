import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../src/api/endpoints.js', () => ({
  getUsers: vi.fn(),
}));

const { getUsers } = await import('../../src/api/endpoints.js');
const { default: AssigneeSelect } = await import('../../src/features/tickets/AssigneeSelect.jsx');
const { renderWithProviders, createTestStore } = await import(
  '../utils/renderWithProviders.jsx'
);
const { makeUser } = await import('../utils/fixtures.js');

describe('AssigneeSelect — loading users', () => {
  beforeEach(() => {
    getUsers.mockReset();
  });

  it('dispatches fetchUsers (via getUsers) on mount when the user list is empty', () => {
    getUsers.mockResolvedValue([]);
    renderWithProviders(<AssigneeSelect value={null} onChange={vi.fn()} />);

    expect(getUsers).toHaveBeenCalledTimes(1);
  });

  it('does not call getUsers again when the user list is already populated', () => {
    const store = createTestStore({
      users: { items: [makeUser({ id: 1 })], loading: false, error: null },
    });
    renderWithProviders(<AssigneeSelect value={null} onChange={vi.fn()} />, { store });

    expect(getUsers).not.toHaveBeenCalled();
  });
});

describe('AssigneeSelect — rendering and selection', () => {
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

  it('renders an "Unassigned" option plus one option per user', () => {
    renderWithProviders(<AssigneeSelect value={null} onChange={vi.fn()} />, { store });

    expect(screen.getByRole('option', { name: 'Unassigned' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Ada Lovelace' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Alan Turing' })).toBeInTheDocument();
  });

  it('reflects the current value prop as the selected option', () => {
    renderWithProviders(<AssigneeSelect value={2} onChange={vi.fn()} />, { store });
    expect(screen.getByRole('combobox')).toHaveValue('2');
  });

  it('selecting a user calls onChange with that user\'s numeric id', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(<AssigneeSelect value={null} onChange={onChange} />, { store });

    await user.selectOptions(screen.getByRole('combobox'), 'Alan Turing');

    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('selecting "Unassigned" calls onChange with null', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(<AssigneeSelect value={1} onChange={onChange} />, { store });

    await user.selectOptions(screen.getByRole('combobox'), 'Unassigned');

    expect(onChange).toHaveBeenCalledWith(null);
  });
});
