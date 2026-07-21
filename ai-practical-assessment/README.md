# AI Support Ticket Management System

A full-stack Support Ticket Management System built as part of the **JS AI Capability Exercise**. The application enables teams to create, manage, assign, track, and resolve support tickets through a structured workflow while demonstrating AI-assisted software development using **Kiro**.

---

# Project Overview

The project consists of a React frontend and a Node.js/Express backend connected to a PostgreSQL database. It provides REST APIs for ticket management, comments, and users while enforcing business rules such as ticket lifecycle transitions and request validation.

The project demonstrates the complete AI-assisted software development lifecycle including:

- Requirements analysis
- Solution planning
- API design
- Database design
- Implementation
- Testing
- Debugging
- Code review
- Documentation

using **Kiro** as the primary AI assistant.

---

# Features

## Ticket Management

- Create support tickets
- View all tickets
- View ticket details
- Update ticket information
- Delete tickets (if permitted)
- Assign tickets to users

---

## Ticket Lifecycle

Supported workflow:

```

Open
↓
In Progress
↓
Resolved
↓
Closed

```

Additional transitions:

- Open → Cancelled
- In Progress → Cancelled

Invalid transitions are rejected by the backend.

---

## Comments

- Add comments to tickets
- View ticket discussion history

---

## Search & Filtering

- Search tickets
- Filter by ticket status

---

## Validation

The backend validates:

- Required fields
- Invalid status changes
- Invalid requests
- Missing resources
- Business rules

---

## Error Handling

Centralized Express error handling provides meaningful API responses for:

- Validation failures
- Resource not found
- Invalid operations
- Internal server errors

---

# Technology Stack

## Frontend

- React
- Vite
- Redux Toolkit
- React Router
- Axios
- JavaScript

## Backend

- Node.js
- Express.js

## Database

- PostgreSQL
- pg

## Testing

- Vitest
- Supertest

## Environment Management

- dotenv

## Version Control

- Git
- GitHub

## AI Tool

- Kiro

---

# Project Structure

```

ai-support-ticket-management-system/

├── backend/
│ ├── src/
│ │ ├── controllers/
│ │ ├── routes/
│ │ ├── services/
│ │ ├── middleware/
│ │ ├── db/
│ │ ├── shared/
│ │ └── index.js
│
├── frontend/
│ ├── src/
│ ├── public/
│ └── package.json
│
├── documentation/
├── ai-prompts/
├── tool-specific/
└── README.md
---

# Installation

## Clone the Repository

```bash
git clone <repository-url>
cd ai-support-ticket-management-system
```

---

# Backend Setup

Install backend dependencies:

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory.

Example:

```env
PORT=<server_port>
DATABASE_URL=<database_connection_string>
```

Initialize the database (if applicable):

```bash
npm run db:setup
```

Start the backend server:

```bash
npm start
```

The backend will run on the port configured in the `.env` file.

Health Check Endpoint:

```http
GET /api/health
```

---

# Frontend Setup

Install frontend dependencies:

```bash
cd frontend
npm install
```

Start the development server:

```bash
npm run dev
```

The frontend will run on the URL displayed by the Vite development server (typically `http://localhost:<port>`).

---

# Running Tests

# Backend

```bash
cd backend
npm test
```

# Frontend

```bash
cd frontend
npm test
```

---

# API Modules

The backend exposes RESTful APIs for managing:

- Tickets
- Comments
- Users
- Health Checks

All API endpoints are available under the following base path:

```text
/api
```

---

# AI-Assisted Development

Kiro was used throughout the software development lifecycle to assist with:

- Requirements analysis
- Feature planning
- API design
- Database schema design
- Code generation
- Unit and integration test generation
- Debugging
- Documentation
- Code review

All AI-generated suggestions were manually reviewed, validated, and refined before being incorporated into the final implementation.

---

# Documentation

The repository includes comprehensive documentation covering:

- Candidate Information
- Tool Workflow
- Requirements Analysis
- Acceptance Criteria
- Implementation Plan
- Design Notes
- API Contract
- Data Model
- UI Flow
- Test Strategy
- Test Results
- Debugging Notes
- Code Review Notes
- Review Fixes
- Pull Request Description
- Reflection
- Final AI Usage Summary

---

# Future Enhancements

Potential future improvements include:

- Authentication and authorization
- Email notifications
- File attachments
- Advanced search and filtering
- Dashboard analytics
- Pagination and sorting
- Swagger / OpenAPI documentation
- Docker containerization
- CI/CD pipeline integration