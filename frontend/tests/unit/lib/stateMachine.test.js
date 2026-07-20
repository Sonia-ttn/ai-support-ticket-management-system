import { describe, it, expect } from 'vitest';
import {
  ALLOWED_TRANSITIONS,
  TERMINAL_STATES,
  legalTargets,
  canTransition,
  isTerminal,
} from '../../../src/lib/stateMachine.js';

describe('stateMachine (frontend mirror)', () => {
  it('mirrors the backend allowed-transitions map exactly', () => {
    expect(ALLOWED_TRANSITIONS).toEqual({
      Open: ['In_Progress', 'Cancelled'],
      In_Progress: ['Resolved', 'Cancelled'],
      Resolved: ['Closed'],
      Closed: [],
      Cancelled: [],
    });
  });

  it('exposes the terminal states', () => {
    expect(TERMINAL_STATES).toEqual(['Closed', 'Cancelled']);
  });

  describe('legalTargets', () => {
    it('returns the allowed next statuses for each source status', () => {
      expect(legalTargets('Open')).toEqual(['In_Progress', 'Cancelled']);
      expect(legalTargets('In_Progress')).toEqual(['Resolved', 'Cancelled']);
      expect(legalTargets('Resolved')).toEqual(['Closed']);
    });

    it('returns an empty array for terminal statuses', () => {
      expect(legalTargets('Closed')).toEqual([]);
      expect(legalTargets('Cancelled')).toEqual([]);
    });

    it('returns an empty array for unknown statuses', () => {
      expect(legalTargets('Bogus')).toEqual([]);
      expect(legalTargets(undefined)).toEqual([]);
    });

    it('returns a fresh array copy that does not mutate the source map', () => {
      const targets = legalTargets('Open');
      targets.push('Closed');
      expect(ALLOWED_TRANSITIONS.Open).toEqual(['In_Progress', 'Cancelled']);
    });
  });

  describe('canTransition', () => {
    it('permits every legal transition', () => {
      expect(canTransition('Open', 'In_Progress')).toBe(true);
      expect(canTransition('Open', 'Cancelled')).toBe(true);
      expect(canTransition('In_Progress', 'Resolved')).toBe(true);
      expect(canTransition('In_Progress', 'Cancelled')).toBe(true);
      expect(canTransition('Resolved', 'Closed')).toBe(true);
    });

    it('rejects the invalid Resolved -> In_Progress reopen transition', () => {
      expect(canTransition('Resolved', 'In_Progress')).toBe(false);
    });

    it('rejects transitions out of terminal states', () => {
      expect(canTransition('Closed', 'Open')).toBe(false);
      expect(canTransition('Cancelled', 'Open')).toBe(false);
    });

    it('rejects transitions from an unknown status', () => {
      expect(canTransition('Bogus', 'Open')).toBe(false);
    });
  });

  describe('isTerminal', () => {
    it('is true for Closed and Cancelled', () => {
      expect(isTerminal('Closed')).toBe(true);
      expect(isTerminal('Cancelled')).toBe(true);
    });

    it('is false for non-terminal statuses', () => {
      expect(isTerminal('Open')).toBe(false);
      expect(isTerminal('In_Progress')).toBe(false);
      expect(isTerminal('Resolved')).toBe(false);
    });
  });
});
