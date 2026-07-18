import React from 'react';
import { legalTargets, isTerminal } from '../../lib/stateMachine.js';

// ---------------------------------------------------------------------------
// StatusTransitionControl — offers only legal status transitions
// (Requirements R4.1, R4.2, R4.3, R4.4, R4.5, R4.8)
// ---------------------------------------------------------------------------
// Renders a control that lets the user move a ticket to one of the statuses
// that are legal from its current status, derived from the frontend mirror of
// the backend state machine (`../../lib/stateMachine.js`). Only legal targets
// are ever offered, so illegal transitions (e.g. Resolved -> In_Progress) can
// never be selected here. When the ticket is in a terminal status (Closed or
// Cancelled) the control is disabled entirely and a short message is shown.
//
// The backend remains authoritative; this control is a UX aid only.
//
// Props:
//   - currentStatus: string          — the ticket's current status
//   - onTransition(nextStatus): void — callback invoked with the chosen status
// ---------------------------------------------------------------------------

/**
 * @param {object} props
 * @param {string} props.currentStatus - The ticket's current status.
 * @param {(nextStatus: string) => void} props.onTransition - Called with the
 *   chosen legal next status when the user applies a transition.
 */
export default function StatusTransitionControl({ currentStatus, onTransition }) {
  const terminal = isTerminal(currentStatus);
  const targets = legalTargets(currentStatus);

  // Terminal statuses (Closed/Cancelled) are read-only: disable everything.
  if (terminal || targets.length === 0) {
    return (
      <div className="status-transition-control">
        <span className="status-transition-control__label">Status</span>
        <p className="status-transition-control__message" role="note">
          No further transitions
        </p>
      </div>
    );
  }

  return (
    <div className="status-transition-control">
      <span id="status-transition-label" className="status-transition-control__label">
        Change status
      </span>
      <div
        className="status-transition-control__actions"
        role="group"
        aria-labelledby="status-transition-label"
      >
        {targets.map((nextStatus) => (
          <button
            key={nextStatus}
            type="button"
            className="status-transition-control__button"
            onClick={() => onTransition(nextStatus)}
          >
            {nextStatus.replace(/_/g, ' ')}
          </button>
        ))}
      </div>
    </div>
  );
}
