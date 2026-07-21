# Candidate Information

* **Name:** Sonia Brahman
* **Primary AI Tool:** Kiro
* **Project Name:** Support Ticket Management System
* **Tech Stack:**

  * Frontend: React 18, Vite, Redux Toolkit, React Router, Axios
  * Backend: Node.js, Express.js, pg (node-postgres)
  * Database: PostgreSQL (native enums, CHECK constraints, trigram indexes)
  * Testing: Vitest, @testing-library/react, supertest, fast-check
* **Version Control:** Git & GitHub
* **Repository:** https://github.com/Sonia-ttn/ai-support-ticket-management-system

## Project Overview

The Support Ticket Management System is a full-stack web application for managing customer support requests. Users can create, view, edit, assign, and transition tickets through a controlled lifecycle state machine, with comments for collaboration.

Users are pre-seeded in the database. There is no authentication — the acting user is identified via an `X-User-Id` request header. Any user can perform any operation.

### Key Features

* Create tickets with title, description, priority, and optional assignee
* View all tickets with status/priority filtering and keyword search
* Edit ticket fields (title, description, priority)
* Assign/reassign tickets to seeded users
* Status lifecycle state machine (Open → In_Progress → Resolved → Closed, with Cancelled)
* Comment system for ticket collaboration
* Backend validation with typed errors (400, 404, 409)
* PostgreSQL persistence with CHECK constraints and native enums
* 260 passing tests (unit, component, integration)
