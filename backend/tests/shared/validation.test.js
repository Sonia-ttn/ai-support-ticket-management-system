'use strict';

/**
 * Tests for the centralized validation module — the primary defense against
 * invalid data reaching the database. Pure functions, no DB dependency.
 *
 * Priority: High.
 */

import { describe, it, expect } from 'vitest';

const {
  PRIORITIES,
  TITLE_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  MESSAGE_MAX_LENGTH,
  validateTicketCreate,
  validateTicketUpdate,
  validateComment,
} = require('../../src/shared/validation');
const { ValidationError } = require('../../src/shared/errors');

const VALID_TICKET = { title: 'Login broken', description: 'Cannot log in', priority: 'High' };

describe('validateTicketCreate', () => {
  it('accepts a fully valid payload', () => {
    expect(() => validateTicketCreate(VALID_TICKET)).not.toThrow();
  });

  it('rejects a missing title', () => {
    expect(() => validateTicketCreate({ ...VALID_TICKET, title: undefined })).toThrow(
      ValidationError,
    );
  });

  it('rejects an empty/whitespace-only title', () => {
    expect(() => validateTicketCreate({ ...VALID_TICKET, title: '   ' })).toThrow(
      ValidationError,
    );
  });

  it('rejects a missing description', () => {
    expect(() => validateTicketCreate({ ...VALID_TICKET, description: undefined })).toThrow(
      ValidationError,
    );
  });

  it('rejects an empty/whitespace-only description', () => {
    expect(() => validateTicketCreate({ ...VALID_TICKET, description: '  ' })).toThrow(
      ValidationError,
    );
  });

  it('rejects a priority outside the allowed enum', () => {
    expect(() => validateTicketCreate({ ...VALID_TICKET, priority: 'Urgent' })).toThrow(
      ValidationError,
    );
  });

  it('rejects a missing priority', () => {
    expect(() => validateTicketCreate({ ...VALID_TICKET, priority: undefined })).toThrow(
      ValidationError,
    );
  });

  it.each(PRIORITIES)('accepts the valid priority value %s', (priority) => {
    expect(() => validateTicketCreate({ ...VALID_TICKET, priority })).not.toThrow();
  });

  it('rejects a title longer than the maximum length', () => {
    const tooLong = 'a'.repeat(TITLE_MAX_LENGTH + 1);
    expect(() => validateTicketCreate({ ...VALID_TICKET, title: tooLong })).toThrow(
      ValidationError,
    );
  });

  it('accepts a title exactly at the maximum length', () => {
    const maxLength = 'a'.repeat(TITLE_MAX_LENGTH);
    expect(() => validateTicketCreate({ ...VALID_TICKET, title: maxLength })).not.toThrow();
  });

  it('rejects a description longer than the maximum length', () => {
    const tooLong = 'a'.repeat(DESCRIPTION_MAX_LENGTH + 1);
    expect(() => validateTicketCreate({ ...VALID_TICKET, description: tooLong })).toThrow(
      ValidationError,
    );
  });
});

describe('validateTicketUpdate — partial payloads', () => {
  it('accepts an update containing only priority (title/description omitted)', () => {
    expect(() => validateTicketUpdate({ priority: 'Low' })).not.toThrow();
  });

  it('accepts an update containing only title', () => {
    expect(() => validateTicketUpdate({ title: 'New title' })).not.toThrow();
  });

  it('accepts an empty update object (nothing to validate)', () => {
    expect(() => validateTicketUpdate({})).not.toThrow();
  });

  it('rejects title explicitly set to empty', () => {
    expect(() => validateTicketUpdate({ title: '' })).toThrow(ValidationError);
  });

  it('rejects description explicitly set to whitespace-only', () => {
    expect(() => validateTicketUpdate({ description: '   ' })).toThrow(ValidationError);
  });

  it('rejects priority explicitly set to an invalid value', () => {
    expect(() => validateTicketUpdate({ priority: 'Urgent' })).toThrow(ValidationError);
  });
});

describe('validateComment', () => {
  it('accepts a valid non-empty message', () => {
    expect(() => validateComment({ message: 'Looking into this now.' })).not.toThrow();
  });

  it('rejects a missing message', () => {
    expect(() => validateComment({ message: undefined })).toThrow(ValidationError);
  });

  it('rejects an empty/whitespace-only message', () => {
    expect(() => validateComment({ message: '   ' })).toThrow(ValidationError);
  });

  it('rejects a message longer than the maximum length', () => {
    const tooLong = 'a'.repeat(MESSAGE_MAX_LENGTH + 1);
    expect(() => validateComment({ message: tooLong })).toThrow(ValidationError);
  });

  it('accepts a message exactly at the maximum length', () => {
    const maxLength = 'a'.repeat(MESSAGE_MAX_LENGTH);
    expect(() => validateComment({ message: maxLength })).not.toThrow();
  });
});
