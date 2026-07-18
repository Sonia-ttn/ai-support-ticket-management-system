import React from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { selectUserDisplayName } from '../users/userSlice.js';

// ---------------------------------------------------------------------------
// TicketListItem — a single ticket row (Requirement R2.1)
// ---------------------------------------------------------------------------
// Renders the key fields of one ticket (id, title, priority, status,
// assignedTo). Clicking the row navigates to the ticket's detail view at
// `/tickets/:id` via react-router-dom's `useNavigate`.
//
// Props:
//   ticket: {
//     id:         number,
//     title:      string,
//     priority:   'Low' | 'Medium' | 'High' | 'Critical',
//     status:     'Open' | 'In_Progress' | 'Resolved' | 'Closed' | 'Cancelled',
//     assignedTo: number | null,   // user id, or null when unassigned
//     ...                          // other ticket attributes are ignored here
//   }
// ---------------------------------------------------------------------------

function TicketListItem({ ticket }) {
  const navigate = useNavigate();
  // Resolve the assignee id to a display name (hook runs before early return).
  const assigneeName = useSelector((state) =>
    selectUserDisplayName(state, ticket?.assignedTo ?? null),
  );

  if (!ticket) return null;

  const goToDetail = () => navigate(`/tickets/${ticket.id}`);

  // Keyboard access: activate on Enter or Space, matching a native control.
  const handleKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      goToDetail();
    }
  };

  return (
    <tr
      className="ticket-list-item"
      role="button"
      tabIndex={0}
      onClick={goToDetail}
      onKeyDown={handleKeyDown}
      style={{ cursor: 'pointer' }}
    >
      <td className="ticket-list-item__id">{ticket.id}</td>
      <td className="ticket-list-item__title">{ticket.title}</td>
      <td className="ticket-list-item__priority">
        <span className="badge badge--priority" data-value={ticket.priority}>
          {ticket.priority}
        </span>
      </td>
      <td className="ticket-list-item__status">
        <span className="badge badge--status" data-value={ticket.status}>
          {typeof ticket.status === 'string'
            ? ticket.status.replace(/_/g, ' ')
            : ticket.status}
        </span>
      </td>
      <td className="ticket-list-item__assignee">{assigneeName}</td>
    </tr>
  );
}

export default TicketListItem;
