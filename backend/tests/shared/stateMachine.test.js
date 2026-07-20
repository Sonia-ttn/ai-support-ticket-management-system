'use strict';

/**
 * Tests for the ticket lifecycle state machine — the central business rule of
 * the system. This is a pure module with no DB dependency, so tests run
 * against the exported functions directly.
 *
 * Priority: Critical.
 */

import { describe, it, expect } from 'vitest';

const {
  ALLOWED_TRANSITIONS,
  TERMINAL_STATES,
  canTransition,
  assertTransition,
  assertNotClosed,
} = require('../../src/shared/stateMachine');
const { ConflictError } = require('../../src/shared/errors');

describe('stateMachine — valid transitions', () => {
  const validTransitions = [
    ['Open', 'In_Progress'],
    ['In_Progress', 'Resolved'],
    ['Resolved', 'Closed'],
    ['Open', 'Cancelled'],
    ['In_Progress', 'Cancelled'],
  ];

  it.each(validTransitions)('allows %s -> %s', (from, to) => {
    expect(canTransition(from, to)).toBe(true);
    expect(() => assertTransition(from, to)).not.toThrow();
  });
});

describe('stateMachine — invalid transitions', () => {
  it('rejects the explicitly forbidden "reopen" transition Resolved -> In_Progress', () => {
    // This is the one transition the requirements explicitly call out as
    // illegal, and the most likely regression point if the lifecycle logic
    // is ever touched again.
    expect(canTransition('Resolved', 'In_Progress')).toBe(false);
    expect(() => assertTransition('Resolved', 'In_Progress')).toThrow(ConflictError);
  });

  it('rejects skipping a lifecycle stage (Open -> Resolved)', () => {
    expect(canTransition('Open', 'Resolved')).toBe(false);
    expect(() => assertTransition('Open', 'Resolved')).toThrow(ConflictError);
  });

  it('rejects skipping straight to Closed (Open -> Closed)', () => {
    expect(canTransition('Open', 'Closed')).toBe(false);
    expect(() => assertTransition('Open', 'Closed')).toThrow(ConflictError);
  });

  describe.each(TERMINAL_STATES)('no transitions are permitted out of terminal state %s', (terminal) => {
    const allPossibleTargets = ['Open', 'In_Progress', 'Resolved', 'Closed', 'Cancelled'];

    it.each(allPossibleTargets)('rejects %s -> target', (target) => {
      expect(canTransition(terminal, target)).toBe(false);
      expect(() => assertTransition(terminal, target)).toThrow(ConflictError);
    });
  });

  it('rejects an unknown/invalid status as the "from" state', () => {
    expect(canTransition('NotAStatus', 'Open')).toBe(false);
    expect(() => assertTransition('NotAStatus', 'Open')).toThrow(ConflictError);
  });
});

describe('stateMachine — ALLOWED_TRANSITIONS shape', () => {
  it('defines exactly the five documented statuses', () => {
    expect(Object.keys(ALLOWED_TRANSITIONS).sort()).toEqual(
      ['Cancelled', 'Closed', 'In_Progress', 'Open', 'Resolved'].sort(),
    );
  });

  it('marks Closed and Cancelled as terminal (empty transition lists)', () => {
    expect(ALLOWED_TRANSITIONS.Closed).toEqual([]);
    expect(ALLOWED_TRANSITIONS.Cancelled).toEqual([]);
    expect(TERMINAL_STATES.sort()).toEqual(['Cancelled', 'Closed'].sort());
  });
});

describe('assertNotClosed', () => {
  it('throws ConflictError for a Closed ticket', () => {
    expect(() => assertNotClosed({ status: 'Closed' })).toThrow(ConflictError);
  });

  it.each(['Open', 'In_Progress', 'Resolved', 'Cancelled'])(
    'does not throw for a %s ticket',
    (status) => {
      expect(() => assertNotClosed({ status })).not.toThrow();
    },
  );
});
