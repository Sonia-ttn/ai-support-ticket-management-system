'use strict';

import { describe, it, expect } from 'vitest';

const { ValidationError, NotFoundError, ConflictError } = require('../../src/shared/errors');

describe('typed error classes', () => {
  const cases = [
    { Cls: ValidationError, name: 'ValidationError', code: 'VALIDATION_ERROR', httpStatus: 400 },
    { Cls: NotFoundError, name: 'NotFoundError', code: 'NOT_FOUND', httpStatus: 404 },
    { Cls: ConflictError, name: 'ConflictError', code: 'CONFLICT', httpStatus: 409 },
  ];

  for (const { Cls, name, code, httpStatus } of cases) {
    describe(name, () => {
      it('extends Error and preserves the message', () => {
        const err = new Cls('something went wrong');
        expect(err).toBeInstanceOf(Error);
        expect(err).toBeInstanceOf(Cls);
        expect(err.message).toBe('something went wrong');
      });

      it('sets name, machine-readable code, and httpStatus', () => {
        const err = new Cls('msg');
        expect(err.name).toBe(name);
        expect(err.code).toBe(code);
        expect(err.httpStatus).toBe(httpStatus);
      });

      it('captures a stack trace', () => {
        const err = new Cls('msg');
        expect(typeof err.stack).toBe('string');
        expect(err.stack.length).toBeGreaterThan(0);
      });

      it('is throwable and catchable by its type', () => {
        expect(() => {
          throw new Cls('boom');
        }).toThrow(Cls);
      });
    });
  }
});
