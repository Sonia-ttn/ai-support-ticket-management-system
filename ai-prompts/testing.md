# Testing Prompts

## Prompt 1: Test Strategy

**Prompt:**
> Define the test strategy for this project. Backend uses Vitest + supertest. Frontend uses Vitest + @testing-library/react. What should be tested at each level? What should NOT be tested?

**AI Response Summary:**
Proposed a layered strategy: (1) unit tests for pure logic (state machine, validation, errors), (2) service tests with mocked data access, (3) API integration tests with supertest against real Express app (mocked or test DB), (4) frontend slice tests with mocked API, (5) component tests with Testing Library, (6) page-level integration tests. Explicitly excluded: E2E browser tests, performance tests, accessibility audits.

**What Was Accepted/Changed:**
- Accepted the layering
- Decided to use vi.spyOn for service mocking instead of the initially suggested vi.mock approach

---

## Prompt 2: State Machine Tests

**Prompt:**
> Write exhaustive tests for stateMachine.js. Test every valid transition succeeds, every invalid transition throws ConflictError with correct message, terminal states reject all transitions, and assertNotClosed throws for Closed tickets only.

**AI Response Summary:**
Generated a test file with describe blocks for canTransition, assertTransition, and assertNotClosed. Covered all 5×5 from/to combinations (25 cases), verified error messages include the attempted transition string, and tested assertNotClosed with each status value.

**What Was Accepted/Changed:**
- Accepted fully — comprehensive coverage of the transition matrix

---

## Prompt 3: Component Test Generation

**Prompt:**
> Write tests for TicketForm.jsx using @testing-library/react. Test: (1) submit button disabled when title is empty, (2) submit button disabled when description is empty, (3) inline error message appears for empty required fields, (4) valid input enables submit and calls onSubmit with correct data, (5) edit mode pre-fills fields from existing ticket.

**AI Response Summary:**
Generated test file with render helper wrapping in Provider (mocked store with users), user-event interactions for typing and selecting, assertions on button disabled state, getByText for error messages, and waitFor on form submission callback.

**What Was Accepted/Changed:**
- Accepted the test structure
- Modified: adjusted the Redux store mock to include the userSlice state needed for the AssigneeSelect within the form

---

## Prompt 4: API Integration Tests

**Prompt:**
> Write supertest integration tests for the ticket endpoints. Test: POST /api/tickets (201 with valid data, 400 with missing title), GET /api/tickets (200 with filters), GET /api/tickets/:id (200, 404), PATCH /api/tickets/:id/status (200 valid transition, 409 invalid). Use X-User-Id header on all requests.

**AI Response Summary:**
Generated test file using supertest against the Express app, with beforeAll creating test data and afterAll cleanup. Each test sets X-User-Id header, sends appropriate body, and asserts status code + response shape. Error tests verify the `{ error: { code, message } }` structure.

**What Was Accepted/Changed:**
- Accepted the structure
- Modified: used vi.spyOn on data-access modules instead of hitting a real test database (faster, no DB dependency in CI)
