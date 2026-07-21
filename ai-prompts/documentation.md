# Documentation Prompts

## Prompt 1: API Contract Document

**Prompt:**
> Generate a complete API contract document for the Support Ticket Management System. Cover all endpoints with request/response shapes, query parameters, error responses, and the X-User-Id header convention. Include the valid status transitions table.

**AI Response Summary:**
Generated a comprehensive API contract with: common headers table, error response shape, health check endpoint, all ticket endpoints (list, get, create, update, assign, transition), comment endpoints (list, create), user endpoint (list). Each endpoint includes purpose, parameters, request body schema, response shape, and error conditions with HTTP status codes.

**What Was Accepted/Changed:**
- Accepted as the authoritative API reference
- Minor correction: added the note that `assignedTo` can be `null` (not just omitted) in responses

---

## Prompt 2: Assessment Documentation

**Prompt:**
> Generate the content for the AI practical assessment submission files: tool-workflow.md, requirements-analysis.md, implementation-plan.md, design-notes.md, test-strategy.md, debugging-notes.md, review-fixes.md, reflection.md, pr-description.md, and final-ai-usage-summary.md. Base everything on the actual project — the real stack, real bugs encountered, real decisions made.

**AI Response Summary:**
Generated content for all requested files covering the actual development experience: real debugging issues (dotenv, PG16 permissions, Vitest CJS), real code review findings (4 bugs), real architecture decisions (plain SQL, no ORM), and actual test counts (260 tests).

**What Was Accepted/Changed:**
- Reviewed each file for factual accuracy against the actual codebase
- Corrected test counts and file counts where estimates didn't match reality
- Ensured no references to tools/libraries not actually used (Prisma, Gemini)

---

## Prompt 3: README and Setup Instructions

**Prompt:**
> Generate a README.md with: project overview, prerequisites (Node.js, PostgreSQL), setup steps (clone, install deps, create database, configure .env, run schema, seed, start backend, start frontend), how to run tests, and project structure overview.

**AI Response Summary:**
Generated a complete README with step-by-step instructions including exact commands for PostgreSQL database creation, .env configuration (with placeholder values), npm scripts for schema setup and running both servers, and test commands for backend and frontend.

**What Was Accepted/Changed:**
- Accepted structure and commands
- Added note about PostgreSQL 16 schema permissions for developers who encounter the same issue
