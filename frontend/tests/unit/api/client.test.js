import { describe, it, expect, beforeEach } from 'vitest';
import client, { setCurrentUserId, getCurrentUserId } from '../../../src/api/client.js';

// ---------------------------------------------------------------------------
// Tests for the shared Axios instance's request interceptor and the
// current-user id getter/setter. The interceptor is exercised by invoking its
// registered `fulfilled` handler directly against a fake request config —
// the standard way to test an Axios interceptor without a network layer.
// ---------------------------------------------------------------------------

function runRequestInterceptor(config) {
  const handler = client.interceptors.request.handlers[0].fulfilled;
  return handler(config);
}

describe('api/client — current user id getter/setter', () => {
  it('defaults to 1 when unset', () => {
    // Default is established at module load; restore it after each test that
    // changes it so other tests are not affected.
    expect(getCurrentUserId()).toBe(1);
  });

  it('setCurrentUserId updates the value returned by getCurrentUserId', () => {
    setCurrentUserId(5);
    expect(getCurrentUserId()).toBe(5);
    setCurrentUserId(1); // restore default for other tests
  });
});

describe('api/client — request interceptor', () => {
  beforeEach(() => {
    setCurrentUserId(1);
  });

  it('attaches the X-User-Id header using the current user id', () => {
    const config = runRequestInterceptor({ headers: {} });
    expect(config.headers['X-User-Id']).toBe(1);
  });

  it('reflects an updated current user id on subsequent requests', () => {
    setCurrentUserId(7);
    const config = runRequestInterceptor({ headers: {} });
    expect(config.headers['X-User-Id']).toBe(7);
    setCurrentUserId(1); // restore default
  });

  it('initializes headers when the request config has none', () => {
    const config = runRequestInterceptor({});
    expect(config.headers['X-User-Id']).toBe(1);
  });
});
