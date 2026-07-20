import React from 'react';
import { useSelector } from 'react-redux';

import { selectUsers } from '../users/userSlice.js';

// ---------------------------------------------------------------------------
// CommentList — displays a ticket's comment thread (Requirement R7.1)
// ---------------------------------------------------------------------------
// A presentational, props-driven component that renders comments in the order
// they are received. The backend returns comments ordered by `createdAt`
// ascending and `commentSlice` preserves that order, so this component MUST NOT
// re-sort — it renders `comments` as given. Each entry shows the message, the
// author (createdBy), and the createdAt timestamp. When there are no comments,
// an empty-state message is shown.
//
// Props:
//   comments: Array<{
//     id:        number,
//     ticketId:  number,
//     message:   string,
//     createdBy: number,          // user id of the author
//     createdAt: string | Date,
//   }>
// ---------------------------------------------------------------------------

/**
 * Format a timestamp for display. Falls back to the raw value if it cannot be
 * parsed into a valid Date.
 * @param {string | Date | null | undefined} value
 * @returns {string}
 */
function formatTimestamp(value) {
  if (value == null) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString();
}

/**
 * @param {object} props
 * @param {Array<object>} [props.comments] - Comments in display order (ascending).
 */
export default function CommentList({ comments }) {
  const items = comments ?? [];
  // Build an id -> displayName lookup from the already-loaded users slice so
  // comment authors show names instead of numeric ids (BUG 4). No extra API
  // call is made here; the users are loaded elsewhere (e.g. AssigneeSelect,
  // the list page). Missing users degrade gracefully to "User #<id>".
  const users = useSelector(selectUsers);
  const authorName = (userId) => {
    if (userId == null) return 'Unknown';
    const user = users.find((u) => u.id === userId);
    return user ? user.displayName : `User #${userId}`;
  };

  if (items.length === 0) {
    return (
      <p className="comment-list__empty" role="note">
        No comments yet
      </p>
    );
  }

  return (
    <ul className="comment-list">
      {/* Render in received order — do NOT re-sort (already ascending by createdAt). */}
      {items.map((comment) => (
        <li key={comment.id} className="comment-list__item">
          <p className="comment-list__message">{comment.message}</p>
          <div className="comment-list__meta">
            <span className="comment-list__author">{authorName(comment.createdBy)}</span>
            <time className="comment-list__timestamp" dateTime={String(comment.createdAt)}>
              {formatTimestamp(comment.createdAt)}
            </time>
          </div>
        </li>
      ))}
    </ul>
  );
}
