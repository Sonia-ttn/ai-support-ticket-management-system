import React from 'react';
import { useSelector } from 'react-redux';
import { selectUserDisplayName } from '../users/userSlice.js';

// ---------------------------------------------------------------------------
// TicketDetail — display-only view of a ticket's fields and metadata
// (Requirement R2.2)
// ---------------------------------------------------------------------------
// A presentational, props-driven component that renders a single ticket's
// attributes (title, description, priority, status, assignedTo, createdBy) and
// metadata timestamps (createdAt, updatedAt). It is intentionally display-only:
// edit, assignment, and status-transition controls are composed around it by
// the ticket detail page (task 11.11), not here.
//
// Props:
//   ticket: {
//     id:          number,
//     title:       string,
//     description: string,
//     priority:    'Low' | 'Medium' | 'High' | 'Critical',
//     status:      'Open' | 'In_Progress' | 'Resolved' | 'Closed' | 'Cancelled',
//     assignedTo:  number | null,   // user id, or null when unassigned
//     createdBy:   number,          // user id of the creator
//     createdAt:   string | Date,
//     updatedAt:   string | Date,
//   }
// ---------------------------------------------------------------------------

/**
 * Format a timestamp for display. Falls back to the raw value if it cannot be
 * parsed into a valid Date.
 * @param {string | Date | null | undefined} value
 * @returns {string}
 */
function formatTimestamp(value) {
  if (value == null) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString();
}

/**
 * @param {object} props
 * @param {object} props.ticket - The ticket to display.
 */
export default function TicketDetail({ ticket }) {
  // Resolve user ids to display names for read-only display. Hooks must run
  // before any early return, so these are called unconditionally.
  const assigneeName = useSelector((state) =>
    selectUserDisplayName(state, ticket?.assignedTo ?? null),
  );
  const createdByName = useSelector((state) =>
    selectUserDisplayName(state, ticket?.createdBy ?? null),
  );

  if (!ticket) return null;

  return (
    <article className="ticket-detail">
      <header className="ticket-detail__header">
        <h2 className="ticket-detail__title">{ticket.title}</h2>
      </header>

      <p className="ticket-detail__description">{ticket.description}</p>

      <dl className="ticket-detail__meta">
        <div className="ticket-detail__meta-row">
          <dt>Priority</dt>
          <dd className="ticket-detail__priority">
            <span className="badge badge--priority" data-value={ticket.priority}>
              {ticket.priority}
            </span>
          </dd>
        </div>
        <div className="ticket-detail__meta-row">
          <dt>Status</dt>
          <dd className="ticket-detail__status">
            <span className="badge badge--status" data-value={ticket.status}>
              {typeof ticket.status === 'string'
                ? ticket.status.replace(/_/g, ' ')
                : ticket.status}
            </span>
          </dd>
        </div>
        <div className="ticket-detail__meta-row">
          <dt>Assigned to</dt>
          <dd className="ticket-detail__assignee">{assigneeName}</dd>
        </div>
        <div className="ticket-detail__meta-row">
          <dt>Created by</dt>
          <dd className="ticket-detail__created-by">{createdByName}</dd>
        </div>
        <div className="ticket-detail__meta-row">
          <dt>Created at</dt>
          <dd className="ticket-detail__created-at">
            {formatTimestamp(ticket.createdAt)}
          </dd>
        </div>
        <div className="ticket-detail__meta-row">
          <dt>Updated at</dt>
          <dd className="ticket-detail__updated-at">
            {formatTimestamp(ticket.updatedAt)}
          </dd>
        </div>
      </dl>
    </article>
  );
}
