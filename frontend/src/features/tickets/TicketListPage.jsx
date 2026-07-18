import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

import TicketFilters from './TicketFilters.jsx';
import TicketList from './TicketList.jsx';
import {
  fetchTickets,
  selectTickets,
  selectTicketsLoading,
  selectTicketsError,
} from './ticketSlice.js';
import { selectFilters } from '../ui/uiSlice.js';
import { fetchUsers, selectUsers } from '../users/userSlice.js';

// ---------------------------------------------------------------------------
// TicketListPage — list all tickets with filter/search (R2.1, R2.3, R2.4)
// ---------------------------------------------------------------------------
// Composes <TicketFilters/> (which reads/writes the filter values in uiSlice)
// and <TicketList/> (presentational). On mount and whenever the derived filter
// values change, it dispatches `fetchTickets(filters)` so the list stays in
// sync with the active status/priority/keyword. Loading and error state come
// from the ticket slice. A link routes to the create-ticket page (R1.1).
// ---------------------------------------------------------------------------

export default function TicketListPage() {
  const dispatch = useDispatch();
  const tickets = useSelector(selectTickets);
  const loading = useSelector(selectTicketsLoading);
  const error = useSelector(selectTicketsError);
  const filters = useSelector(selectFilters);
  const users = useSelector(selectUsers);

  // Re-fetch on mount and whenever any filter value changes. Depend on the
  // primitive filter fields (not the object identity) so the effect only runs
  // when the actual values change.
  const { status, priority, q } = filters;
  useEffect(() => {
    dispatch(fetchTickets({ status, priority, q }));
  }, [dispatch, status, priority, q]);

  // Load the seeded users once so ticket rows can show assignee names (not ids).
  useEffect(() => {
    if (users.length === 0) {
      dispatch(fetchUsers());
    }
  }, [dispatch, users.length]);

  return (
    <section className="ticket-list-page">
      <header className="ticket-list-page__header">
        <h1>Tickets</h1>
        <Link className="ticket-list-page__new" to="/tickets/new">
          New ticket
        </Link>
      </header>

      <TicketFilters />

      {error ? (
        <p role="alert" className="ticket-list-page__error">
          {error.error?.message ?? error.message ?? 'Failed to load tickets.'}
        </p>
      ) : null}

      {loading ? (
        <p className="ticket-list-page__loading">Loading tickets…</p>
      ) : (
        <TicketList tickets={tickets} />
      )}
    </section>
  );
}
