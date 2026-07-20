import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { render } from '@testing-library/react';

import ticketReducer from '../../src/features/tickets/ticketSlice.js';
import commentReducer from '../../src/features/comments/commentSlice.js';
import userReducer from '../../src/features/users/userSlice.js';
import uiReducer from '../../src/features/ui/uiSlice.js';

// ---------------------------------------------------------------------------
// renderWithProviders
// ---------------------------------------------------------------------------
// Shared test helper that renders a component/page wrapped in the same Redux
// <Provider> + Router shape the real app uses (see app/store.js and
// main.jsx), so component and integration tests don't have to hand-roll this
// wiring. A partial `preloadedState` can be supplied per test to seed the
// slices (e.g. an already-loaded ticket list, a logged error, etc.).
//
// Usage:
//   renderWithProviders(<TicketListPage />, {
//     preloadedState: { tickets: { items: [...], loading: false, error: null } },
//     route: '/tickets',
//   });
// ---------------------------------------------------------------------------

/** Builds a real store (same reducers as app/store.js) with optional preloaded state. */
export function createTestStore(preloadedState = {}) {
  return configureStore({
    reducer: {
      tickets: ticketReducer,
      comments: commentReducer,
      users: userReducer,
      ui: uiReducer,
    },
    preloadedState,
  });
}

/**
 * @param {React.ReactElement} ui
 * @param {object} [options]
 * @param {object} [options.preloadedState] partial state to seed the store with.
 * @param {import('@reduxjs/toolkit').Store} [options.store] a pre-built store (overrides preloadedState).
 * @param {string} [options.route] initial route for the MemoryRouter.
 * @param {string[]} [options.routerProps] extra props forwarded to MemoryRouter (e.g. initialEntries).
 */
export function renderWithProviders(
  ui,
  { preloadedState = {}, store = createTestStore(preloadedState), route = '/', ...renderOptions } = {},
) {
  function Wrapper({ children }) {
    return (
      <Provider store={store}>
        <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
      </Provider>
    );
  }

  return {
    store,
    ...render(ui, { wrapper: Wrapper, ...renderOptions }),
  };
}

/**
 * Renders a route table (a map of path -> element) inside the same providers,
 * for tests that need real react-router matching/navigation (e.g. asserting
 * that submitting a form navigates to `/tickets/:id`).
 *
 * @param {Record<string, React.ReactElement>} routes e.g. { '/tickets/new': <CreateTicketPage/>, '/tickets/:id': <TicketDetailPage/> }
 * @param {object} [options] same options as renderWithProviders.
 */
export function renderRoutesWithProviders(routes, options = {}) {
  const element = (
    <Routes>
      {Object.entries(routes).map(([path, el]) => (
        <Route key={path} path={path} element={el} />
      ))}
    </Routes>
  );
  return renderWithProviders(element, options);
}
