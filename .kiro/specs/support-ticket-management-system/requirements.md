# Requirements Document

## Introduction

The Support Ticket Management System is a web application that enables organizations to capture, track, assign, and resolve support requests. Users create tickets describing issues, then work those tickets by assigning them, updating fields, adding comments, and driving each ticket through a defined lifecycle to resolution.

Users are seeded in the database. The System assumes a known current acting User for each request; login, registration, and session management are not part of this system. This document defines the requirements for the system only. It intentionally excludes database schema, API design, and implementation code, which are addressed in the design phase. The target technology stack (React with Vite, Redux Toolkit, Node.js, Express.js, and PostgreSQL) is noted for context but does not constrain the requirements below.

## Project Overview

The system provides ticket creation, assignment, commenting, and status tracking. It manages two primary business entities (Ticket and Comment). Any User may view all tickets and perform ticket operations. Each ticket progresses through a controlled lifecycle from creation to closure, with transitions governed by explicit business rules.

## Business Context

Organizations that provide support need a structured way to receive issues, route them to the right people, communicate progress, and track resolution. Without a central system, requests are lost in email, ownership is unclear, and response times are inconsistent. This system centralizes support requests, records ownership through assignment, preserves a communication trail through comments, and makes ticket state explicit through a defined lifecycle. The primary business outcomes are faster resolution, clear accountability, and an auditable history of each support interaction.

## Glossary

- **System**: The Support Ticket Management System, including its frontend and backend components.
- **Ticket**: A record representing a single support request, with attributes id, title, description, priority, status, assignedTo, createdBy, createdAt, and updatedAt.
- **Comment**: A record representing a single message attached to a Ticket, with attributes id, ticketId, message, createdBy, and createdAt.
- **User**: A seeded account in the System that acts within the System.
- **Ticket_Owner**: The User identified by a Ticket's createdBy attribute.
- **Assignee**: The User identified by a Ticket's assignedTo attribute.
- **Priority**: The urgency classification of a Ticket. One of Low, Medium, High, or Critical.
- **Status**: The current lifecycle state of a Ticket. One of Open, In_Progress, Resolved, Closed, or Cancelled.
- **Validator**: The System component that checks input data against defined constraints.

## Requirements

### Requirement 1: Ticket Creation

**User Story:** As a User, I want to create a support ticket, so that my issue is recorded and addressed.

#### Acceptance Criteria

1. WHEN a User submits a Ticket with a title, a description, and a priority, THE System SHALL create a Ticket and store the id, title, description, priority, status, assignedTo, createdBy, createdAt, and updatedAt attributes.
2. WHEN a Ticket is created, THE System SHALL set the status attribute to Open.
3. WHEN a Ticket is created, THE System SHALL set the createdBy attribute to the identifier of the User who submitted the Ticket.
4. WHEN a Ticket is created, THE System SHALL set the createdAt and updatedAt attributes to the current timestamp.
5. WHEN a Ticket is created without an Assignee, THE System SHALL set the assignedTo attribute to unassigned.
6. IF a Ticket is submitted without a title, THEN THE Validator SHALL reject the submission and return a message identifying the missing title.
7. IF a Ticket is submitted without a description, THEN THE Validator SHALL reject the submission and return a message identifying the missing description.
8. IF a Ticket is submitted with a priority value outside the set {Low, Medium, High, Critical}, THEN THE Validator SHALL reject the submission and return a message identifying the invalid priority.

### Requirement 2: Ticket Viewing and Listing

**User Story:** As a User, I want to view all tickets, so that I can track their progress.

#### Acceptance Criteria

1. WHEN a User requests a Ticket list, THE System SHALL return all Tickets.
2. WHEN a User requests a single Ticket, THE System SHALL return the Ticket attributes and its associated Comments.
3. WHERE a User applies a filter by status or priority, THE System SHALL return only Tickets matching the selected filter values.
4. WHERE a User provides a keyword search term, THE System SHALL return only Tickets whose title or description contains the keyword.
5. IF a User requests a Ticket that does not exist, THEN THE System SHALL return a not-found error message.

### Requirement 3: Ticket Assignment

**User Story:** As a User, I want tickets assigned to a responsible person, so that ownership of work is clear.

#### Acceptance Criteria

1. WHEN a User assigns a Ticket to an existing User, THE System SHALL set the assignedTo attribute to the identifier of the selected User.
2. WHEN the assignedTo attribute of a Ticket changes, THE System SHALL update the updatedAt attribute to the current timestamp.
3. IF a User attempts to assign a Ticket to an assignedTo value that does not reference an existing User, THEN THE System SHALL reject the assignment and return a message identifying the invalid assignee.
4. WHEN a User reassigns a Ticket that already has an Assignee, THE System SHALL replace the assignedTo attribute with the identifier of the newly selected User.

### Requirement 4: Ticket Status Lifecycle Management

**User Story:** As a User, I want to move a ticket through defined states, so that its progress is visible and controlled.

#### Acceptance Criteria

1. WHEN a User changes a Ticket status from Open to In_Progress, THE System SHALL update the status attribute to In_Progress and update the updatedAt attribute to the current timestamp.
2. WHEN a User changes a Ticket status from In_Progress to Resolved, THE System SHALL update the status attribute to Resolved and update the updatedAt attribute to the current timestamp.
3. WHEN a User changes a Ticket status from Resolved to Closed, THE System SHALL update the status attribute to Closed and update the updatedAt attribute to the current timestamp.
4. WHEN a User changes a Ticket status from Open to Cancelled, THE System SHALL update the status attribute to Cancelled and update the updatedAt attribute to the current timestamp.
5. WHEN a User changes a Ticket status from In_Progress to Cancelled, THE System SHALL update the status attribute to Cancelled and update the updatedAt attribute to the current timestamp.
6. IF a User requests a status transition from Resolved to In_Progress, THEN THE System SHALL reject the transition and return a message identifying the invalid transition.
7. IF a User requests a status transition that is not defined in the Ticket Lifecycle, THEN THE System SHALL reject the transition and return a message identifying the invalid transition.
8. WHILE a Ticket status is Closed, THE System SHALL reject any change to the title, description, priority, or assignedTo attributes and return a message stating the Ticket is closed.

### Requirement 5: Ticket Editing

**User Story:** As a User, I want to update the details of a ticket, so that it holds accurate information.

#### Acceptance Criteria

1. WHEN a User updates the title, description, or priority of a Ticket that is not Closed, THE System SHALL store the updated values and update the updatedAt attribute to the current timestamp.
2. IF a User updates a Ticket title to an empty value, THEN THE Validator SHALL reject the update and return a message identifying the missing title.
3. IF a User updates a Ticket priority to a value outside the set {Low, Medium, High, Critical}, THEN THE Validator SHALL reject the update and return a message identifying the invalid priority.

### Requirement 6: Comment Creation

**User Story:** As a User, I want to add comments to a ticket, so that I can communicate about the issue.

#### Acceptance Criteria

1. WHEN a User submits a non-empty message for an existing Ticket, THE System SHALL create a Comment and store the id, ticketId, message, createdBy, and createdAt attributes.
2. WHEN a Comment is created, THE System SHALL set the ticketId attribute to the identifier of the associated Ticket.
3. WHEN a Comment is created, THE System SHALL set the createdBy attribute to the identifier of the User who submitted the Comment.
4. WHEN a Comment is created, THE System SHALL set the createdAt attribute to the current timestamp.
5. IF a User submits a Comment with an empty message, THEN THE Validator SHALL reject the submission and return a message identifying the missing message.
6. WHILE a Ticket status is Closed, THE System SHALL reject new Comments on that Ticket and return a message stating the Ticket is closed.

### Requirement 7: Comment Viewing

**User Story:** As a User, I want to read the comment history of a ticket, so that I understand the full context of the issue.

#### Acceptance Criteria

1. WHEN a User requests a Ticket's Comments, THE System SHALL return all Comments associated with that Ticket ordered by createdAt in ascending order.

### Requirement 8: Data Persistence and Integrity

**User Story:** As a User, I want ticket and comment data to remain consistent and durable, so that the support history is reliable and available across restarts.

#### Acceptance Criteria

1. THE System SHALL assign each Ticket a unique id.
2. THE System SHALL assign each Comment a unique id.
3. THE System SHALL associate each Comment with exactly one existing Ticket through the ticketId attribute.
4. IF a request attempts to create a Comment referencing a ticketId that does not exist, THEN THE System SHALL reject the request and return a not-found error message.
5. FOR ALL Tickets, THE System SHALL maintain a createdAt timestamp that is less than or equal to the updatedAt timestamp.
6. THE System SHALL persist Ticket and Comment records durably so that all stored records remain available after the System restarts.

## Entities

### Ticket

| Attribute | Description |
| --- | --- |
| id | Unique identifier of the Ticket |
| title | Short summary of the support request |
| description | Detailed explanation of the issue |
| priority | Urgency classification: Low, Medium, High, or Critical |
| status | Lifecycle state: Open, In_Progress, Resolved, Closed, or Cancelled |
| assignedTo | Identifier of the User responsible for the Ticket, or unassigned |
| createdBy | Identifier of the User who created the Ticket (Ticket_Owner) |
| createdAt | Timestamp when the Ticket was created |
| updatedAt | Timestamp when the Ticket was last modified |

### Comment

| Attribute | Description |
| --- | --- |
| id | Unique identifier of the Comment |
| ticketId | Identifier of the Ticket the Comment belongs to |
| message | Text content of the Comment |
| createdBy | Identifier of the User who created the Comment |
| createdAt | Timestamp when the Comment was created |

## Business Rules

1. A Ticket is created with status Open.
2. The Assignee of a Ticket SHALL reference an existing seeded User.
3. Any change to a Ticket attribute updates the updatedAt timestamp.
4. A Closed Ticket is terminal and read-only; attribute edits, assignment changes, new Comments, and further status transitions are all rejected. There is no reopen transition.
5. Each Comment belongs to exactly one Ticket.
6. Status transitions are restricted to the transitions defined in the Ticket Lifecycle.
7. Cancelled is a terminal state reachable only from Open or In_Progress; no transitions out of Cancelled are permitted.
8. The transition Resolved → In_Progress is invalid; there is no reopen transition.

## Ticket Lifecycle

The Ticket status attribute follows a controlled state model.

- **Open**: Initial state on creation. Allowed transitions: Open → In_Progress, Open → Cancelled.
- **In_Progress**: Work is underway. Allowed transitions: In_Progress → Resolved, In_Progress → Cancelled.
- **Resolved**: A solution has been provided. Allowed transition: Resolved → Closed. There is no reopen transition (Resolved → In_Progress is invalid).
- **Closed**: The Ticket is complete, terminal, and read-only. No further transitions are permitted.
- **Cancelled**: The Ticket has been cancelled. This is a terminal state reachable only from Open or In_Progress. No further transitions are permitted.

Any transition not listed above is invalid and SHALL be rejected per Requirement 4.

```
Open ──▶ In_Progress ──▶ Resolved ──▶ Closed
 │            │
 ▼            ▼
Cancelled  Cancelled
```

## Validation Rules

1. Ticket title is required and SHALL be non-empty.
2. Ticket description is required and SHALL be non-empty.
3. Ticket priority is required and SHALL be one of {Low, Medium, High, Critical}.
4. Ticket status SHALL be one of {Open, In_Progress, Resolved, Closed, Cancelled}.
5. Comment message is required and SHALL be non-empty.
6. Comment ticketId SHALL reference an existing Ticket.
7. Assignee SHALL reference an existing User.
8. Status transitions SHALL follow the Ticket Lifecycle.

## Error Handling

1. Missing or empty required fields SHALL produce a validation error identifying the field.
2. Invalid enumerated values (priority, status) SHALL produce a validation error identifying the invalid value.
3. Requests for non-existent Tickets or Comments SHALL produce a not-found error.
4. Invalid status transitions SHALL produce an error identifying the attempted transition.

## Edge Cases

1. A Ticket created without an explicit Assignee is stored as unassigned.
2. An attempt to assign a Ticket to a value that does not reference an existing User is rejected.
3. An attempt to edit, assign, comment on, or transition the status of a Closed Ticket is rejected because a Closed Ticket is terminal and read-only.
4. An attempt to perform a status transition not defined in the lifecycle is rejected, including the invalid Resolved → In_Progress transition.
5. A Comment referencing a non-existent ticketId is rejected.
6. Reassignment of a Ticket that already has an Assignee replaces the prior Assignee.
7. A very long title or description is constrained by the field length limits defined in Assumptions.
8. An attempt to transition a Ticket out of the Cancelled state is rejected because Cancelled is terminal.
9. A Ticket may be cancelled only from the Open or In_Progress state; cancelling from any other state is rejected.

## Acceptance Criteria

### Core Acceptance Criteria

- [ ] A user can create a ticket via the UI.
- [ ] A user can view all tickets from the database.
- [ ] A user can open a ticket detail view.
- [ ] A user can update ticket fields and reassign.
- [ ] A user can add comments.
- [ ] Status changes only through valid transitions; invalid ones are rejected.
- [ ] Keyword search and status filter work.
- [ ] Data remains available after restart.
- [ ] Backend validation prevents invalid records.
- [ ] No secrets committed to the repo.
- [ ] State-machine integration tests pass.

## Assumptions

1. Users are seeded in the database with a display name and email; identity of the current acting User is assumed known to the System. There is no login, registration, or session management in this version.
2. Ticket title is limited to 200 characters and description to 5000 characters; Comment message is limited to 5000 characters. Confirmation requested.
3. Priority values are fixed to {Low, Medium, High, Critical} and are not configurable in this version.
4. Concurrent edits are handled with a last-write-wins strategy; optimistic locking is out of scope for this version.
5. Ticket and Comment records are retained indefinitely; there is no automatic archival or deletion policy in this version.
6. Timestamps are stored in UTC.
7. Email notifications on ticket events are not included in this version (see Out of Scope).

## Out of Scope

1. User authentication, registration, login, logout, and session management.
2. Role-based access control and authorization (any User may view all Tickets and perform ticket operations in this version).
3. Security non-functional requirements such as encrypted transport and input sanitization framing (backend input validation is in scope; see Validation Rules).
4. Performance non-functional requirements such as guaranteed response-time bounds.
5. Reliability and availability non-functional requirements such as server-error logging and database-failure handling (durable persistence and availability after restart are in scope; see Requirement 8).
6. Usability and accessibility requirements such as WCAG 2.1 AA conformance, color contrast, keyboard navigation, and control labeling.
7. Email or push notifications for ticket events.
8. File and image attachments on Tickets or Comments.
9. Service level agreement (SLA) timers, escalation rules, and automated routing.
10. Reporting dashboards and analytics.
11. Full-text search across Comments. Basic keyword search over Ticket title and description is in scope (see Requirement 2).
12. Multi-tenant organization separation.
13. Public-facing knowledge base or self-service articles.
14. Integrations with third-party systems (chat, CRM, email inbox ingestion).
15. Ticket deletion by end users.
16. Mobile native applications.
