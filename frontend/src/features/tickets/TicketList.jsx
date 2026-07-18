import React from 'react';
import TicketListItem from './TicketListItem.jsx';

// ---------------------------------------------------------------------------
// TicketList — renders the ticket collection (Requirement R2.1)
// ---------------------------------------------------------------------------
// Accepts a `tickets` array prop and renders one `TicketListItem` per ticket.
// This component does NOT fetch data — the owning page dispatches
// `fetchTickets` and passes the resulting list down, keeping the component
// presentational and easy to test.
//
// When the list is empty (or omitted) it shows a simple "No tickets" message.
//
// Props:
//   tickets: Ticket[]   // the tickets to display; defaults to an empty list
// ---------------------------------------------------------------------------

function TicketList({ tickets = [] }) {
  if (!tickets || tickets.length === 0) {
    return <p className="ticket-list__empty">No tickets</p>;
  }

  return (
    <table className="ticket-list">
      <thead>
        <tr>
          <th scope="col">ID</th>
          <th scope="col">Title</th>
          <th scope="col">Priority</th>
          <th scope="col">Status</th>
          <th scope="col">Assigned To</th>
        </tr>
      </thead>
      <tbody>
        {tickets.map((ticket) => (
          <TicketListItem key={ticket.id} ticket={ticket} />
        ))}
      </tbody>
    </table>
  );
}

export default TicketList;
