import axios from 'axios';

// ---------------------------------------------------------------------------
// Shared Axios instance
// ---------------------------------------------------------------------------
// All API calls go through this single instance. The Vite dev server proxies
// requests to `/api` to the Express backend (see vite.config.js), so a
// relative baseURL is all that's needed here.
//
// Authentication is out of scope for this system and users are pre-seeded in
// the database. The acting user's identity is conveyed on every request via
// the `X-User-Id` header (resolved on the backend into `req.userId`). Rather
// than a login/session, we keep the current user id in a module-level variable
// with a getter/setter so a dev user-picker (or tests) can change it at
// runtime. It defaults to the `VITE_CURRENT_USER_ID` env var, or `1` if unset.
// ---------------------------------------------------------------------------

function readDefaultUserId() {
  // `import.meta.env` is provided by Vite; guard so this also works under
  // non-Vite environments (e.g. certain test setups) without throwing.
  const fromEnv =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_CURRENT_USER_ID
      : undefined;
  return fromEnv != null && fromEnv !== '' ? fromEnv : 1;
}

let currentUserId = readDefaultUserId();

/** Set the current acting user id used for the `X-User-Id` header. */
export function setCurrentUserId(id) {
  currentUserId = id;
}

/** Get the current acting user id. */
export function getCurrentUserId() {
  return currentUserId;
}

const client = axios.create({
  baseURL: '/api',
});

// Request interceptor: inject the acting user's identity on every request.
client.interceptors.request.use((config) => {
  config.headers = config.headers || {};
  config.headers['X-User-Id'] = getCurrentUserId();
  return config;
});

export default client;
