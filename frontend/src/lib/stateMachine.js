// ---------------------------------------------------------------------------
// Ticket Lifecycle State Machine (frontend mirror)
// ---------------------------------------------------------------------------
// This is a pure ES module with NO React/Redux dependencies. It mirrors the
// backend state machine (backend/src/shared/stateMachine.js) exactly so the
// UI can render only legal transition targets and disable controls on terminal
// statuses. The backend remains the authoritative source of truth; this module
// is a UX aid only.
//
// Requirements: R4.1, R4.2, R4.3, R4.4, R4.5
// ---------------------------------------------------------------------------

/**
 * The allowed status transitions. A ticket may transition from a key status to
 * any status contained in its array. Terminal states map to an empty array.
 *
 * @type {Readonly<Record<string, string[]>>}
 */
export const ALLOWED_TRANSITIONS = Object.freeze({
  Open: ['In_Progress', 'Cancelled'],
  In_Progress: ['Resolved', 'Cancelled'],
  Resolved: ['Closed'],
  Closed: [],
  Cancelled: [],
});

/**
 * Terminal statuses. A ticket in one of these statuses is read-only and cannot
 * transition further. Used by the UI to disable transition controls entirely.
 *
 * @type {string[]}
 */
export const TERMINAL_STATES = ['Closed', 'Cancelled'];

/**
 * Returns the array of statuses that a ticket in the given status may
 * transition to. Returns an empty array for terminal or unknown statuses.
 *
 * @param {string} status - The current ticket status.
 * @returns {string[]} The legal next statuses (a fresh array copy).
 */
export function legalTargets(status) {
  const targets = ALLOWED_TRANSITIONS[status];
  return targets ? [...targets] : [];
}

/**
 * Returns true when transitioning from `from` to `to` is permitted by the
 * lifecycle. Mirrors the backend `canTransition` for parity.
 *
 * @param {string} from - The current status.
 * @param {string} to - The proposed next status.
 * @returns {boolean} Whether the transition is allowed.
 */
export function canTransition(from, to) {
  return (ALLOWED_TRANSITIONS[from] || []).includes(to);
}

/**
 * Returns true when the given status is terminal (Closed or Cancelled),
 * meaning the ticket is read-only and has no legal transitions.
 *
 * @param {string} status - The status to check.
 * @returns {boolean} Whether the status is terminal.
 */
export function isTerminal(status) {
  return TERMINAL_STATES.includes(status);
}
