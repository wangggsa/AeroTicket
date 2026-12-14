# AeroTiket --- Project Context & Development Instructions

> **Purpose:** This document is the primary working brief for
> Antigravity IDE when analyzing, planning, implementing, testing, and
> documenting AeroTiket.
>
> **Project identity:** AeroTiket is an academic airport ticket-booking
> system. FlySha is a UI/UX reference only; it is not the product being
> cloned.
>
> **Working rule:** Analyze first, explain decisions, obtain approval at
> the required checkpoints, and only then implement.

---

## 1. Project Overview

**AeroTiket** is a web-based airport flight-ticket booking system
developed for a university Database Systems final project.

The application supports four roles:

1.  **Pelanggan**
2.  **Petugas Check-in**
3.  **Admin**
4.  **Manajemen**

The application is initially intended to run entirely on the developer's
local machine. No paid hosting, domain, cloud database, or production
deployment is required for the current project scope.

### Primary objectives

- Implement the business processes and rules described in the supplied
  AeroTiket academic report.
- Use the existing PostgreSQL schema and existing dummy data as the
  starting point.
- Build a complete frontend and backend with clear separation of
  responsibilities.
- Preserve database and business-rule integrity.
- Provide a responsive interface inspired by FlySha's design system,
  while designing AeroTiket-specific workflows.
- Produce comprehensive technical, user, testing, and
  final-presentation documentation.

## 2. Source-of-Truth Hierarchy

Use these sources in this order:

1.  **AeroTiket academic report** --- source of business requirements,
    entities, relationships, functional requirements, and business
    rules.
2.  **Existing PostgreSQL schema SQL** --- authoritative starting point
    for the actual database structure.
3.  **Existing dummy-data SQL** --- starting point for development and
    demonstration data, after compatibility review and PostgreSQL
    adaptation.
4.  **FlySha repository** --- UI/UX and design-system reference only.
5.  **This document** --- technical decisions and workflow agreements
    established for implementation.

If sources conflict, do not silently choose one. Document the conflict,
explain its impact, propose options, and request approval where the
decision changes schema, relationships, business rules, or feature
scope.

### Existing project files

The developer has supplied these SQL files:

- `query_airport_fp.sql` --- PostgreSQL schema.
- `03_airport_data(2).sql` --- dummy data script that contains
  MySQL-specific syntax and must be reviewed/adapted before being run
  on PostgreSQL.

The developer also supplied the academic report PDF. Inspect the actual
files in the workspace and confirm their exact names and locations; do
not assume paths.

## 3. Confirmed Technology Stack

---

Area Decision

---

Frontend Next.js

Backend Node.js + Express.js

Language TypeScript

Database PostgreSQL

Database GUI pgAdmin 4

Database access `pg` / node-postgres

ORM None; do not introduce Prisma,
Drizzle, or another ORM

Architecture Separate frontend and backend in
one monorepo

Communication REST API

Authentication JWT using
`Authorization: Bearer <token>`

API documentation Swagger / OpenAPI

Package management npm workspaces

Styling Audit FlySha first; use its
relevant design system and
components

Initial runtime Localhost only
-----------------------------------------------------------------------

Use raw SQL through `pg` with parameterized queries. Keep SQL schema
changes in versioned SQL migration files.

## 4. Repository and Monorepo Structure

Use an npm-workspaces monorepo. The intended top-level structure is:

```text
AeroTiket/
├── frontend/
├── backend/
├── database/
│   ├── schema/
│   ├── migrations/
│   ├── seeds/
│   └── README.md
├── docs/
│   ├── architecture/
│   ├── api/
│   ├── user-guide/
│   ├── testing/
│   └── demo/
├── PROJECT_CONTEXT.md
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

This is a target structure, not permission to overwrite an existing
repository. Inspect the current workspace first and propose a migration
plan if its structure differs.

### Frontend architecture

Use a hybrid feature-based and layer-based structure. Organize the
application by business feature, and separate components, hooks,
services, types, validation, and utilities within each feature where
appropriate.

Possible feature domains include:

- authentication
- flight search
- booking
- passengers
- seat selection
- payment
- additional services
- ticket management
- cancellation and refund
- check-in
- boarding pass
- notifications
- admin operations
- management reports

Use shared UI components and a shared design system. Avoid giant page
components and unnecessary abstractions.

### Backend architecture

Use a hybrid feature-based and layer-based structure. Within each
domain, separate responsibilities such as:

- routes
- controllers
- services
- repositories
- validators
- types
- tests

Keep SQL access in repository/data-access modules. Keep business
orchestration in services. Controllers should handle HTTP concerns and
should not contain large business workflows.

## 5. Database: Existing SQL Is the Foundation

**The existing PostgreSQL schema is the official database foundation.**

Antigravity must not rebuild, replace, rename, or redesign the schema
without first presenting the reason, impact, proposed SQL, and receiving
explicit developer approval.

### Required initial database audit

Before implementation:

1.  Read the entire existing schema SQL.
2.  Read the entire dummy-data SQL.
3.  Read the relevant database sections of the academic report.
4.  Inventory all 16 expected entities/tables:
    - `bandara`
    - `maskapai`
    - `pesawat`
    - `kelas_kabin`
    - `kursi`
    - `rute`
    - `penerbangan`
    - `tarif`
    - `pelanggan`
    - `penumpang`
    - `pemesanan`
    - `tiket`
    - `pembayaran`
    - `layanan_tambahan`
    - `tiket_layanan`
    - `refund`
5.  Record primary keys, foreign keys, unique constraints, check
    constraints, indexes, triggers/functions, and relationships.
6.  Verify whether the current SQL actually contains all expected
    objects.
7.  Compare the schema against the report's BR-01 through BR-29 and mark
    each rule as fully enforced, partially enforced, not enforced, or
    not applicable.
8.  Report differences before proposing modifications.

### Known discrepancies to audit --- do not silently fix

- The academic report describes a MySQL implementation with 16 tables,
  2 stored procedures, and 8 triggers.
- The supplied schema SQL is PostgreSQL and currently contains 16
  table definitions and 3 trigger functions/triggers.
- The report itself identifies business-rule enforcement gaps,
  including aircraft schedule overlap (BR-04), payment/booking
  consistency (BR-14), and ticket issuance after successful payment
  (BR-16), among other partial validations.
- The supplied dummy-data script contains MySQL-specific elements such
  as `USE`, `SHA2()`, and MySQL-style conditional/function syntax. It
  is not safe to assume that it runs on PostgreSQL unchanged.
- The report and current SQL may differ in status values, naming,
  constraints, trigger implementation, and seed data.

Produce a database audit report and a proposed PostgreSQL-compatible
seed plan. Preserve existing data and identifiers where feasible. Do not
run destructive scripts or reset the database without explicit approval.

### Migrations and database safety

- Use ordered, versioned SQL migration files.
- Keep schema and seed scripts separate.
- Make migrations understandable and reviewable.
- Never silently drop tables, truncate data, reset sequences, or
  delete existing records.
- Before a migration that changes data or constraints, explain its
  effect and provide a rollback or recovery strategy where practical.
- Use transactions for multi-step operations that must succeed or fail
  as a unit.
- Use parameterized SQL; never concatenate untrusted input into SQL
  strings.

## 6. Critical Authentication and Role Audit

JWT Bearer authentication is the agreed application authentication
mechanism.

The four agreed application roles are:

- `PELANGGAN`
- `PETUGAS_CHECKIN`
- `ADMIN`
- `MANAJEMEN`

However, the currently inspected database structure appears to have a
`pelanggan` account/profile table and may not yet represent
staff/admin/management accounts. Do not invent a new account schema.

### Required audit before implementing authentication

1.  Inspect how `pelanggan` stores credentials and password hashes.
2.  Determine whether and how the three staff roles are represented.
3.  Propose a secure account model that supports all four roles.
4.  Explain the alternatives and their schema/API implications.
5.  Propose account provisioning, activation, and administration
    workflows.
6.  Wait for approval before changing schema or adding account
    tables/columns.

Antigravity must also audit the dummy data and identify whether usable
demo accounts exist for each role. If accounts are missing, propose a
safe seed addition and wait for approval before altering existing data.

### Authentication and authorization expectations

- Hash passwords using a modern password-hashing algorithm such as
  Argon2id or bcrypt; never store plaintext passwords.
- Use JWT access-token expiry and a clearly explained token lifecycle.
- Verify tokens on protected routes.
- Enforce role permissions on the backend, not only by hiding frontend
  UI.
- Do not put secrets in source code or commit them.
- Do not log passwords, raw tokens, or sensitive identity-document
  values.
- Explain logout/token invalidation limitations if using stateless
  JWTs and propose a proportionate solution.

## 7. Roles and Application Areas

Each role has its own dashboard and navigation, while sharing one
consistent AeroTiket design system.

### Pelanggan

Planned capabilities, subject to report/schema audit:

- Register and log in.
- Search and filter flights.
- View flight details and fares.
- Create bookings.
- Enter passenger details and identity-document information.
- Select seats through a visual seat map.
- Select additional services where available.
- Complete simulated payment.
- View booking and ticket history.
- Request cancellation/refund subject to the approved business rules.
- Perform online check-in when eligible.
- View and download a boarding pass PDF.
- Receive in-app notifications.

### Petugas Check-in

Planned capabilities:

- Search booking/ticket/passenger records using approved identifiers.
- Review ticket and passenger details needed for check-in.
- Verify check-in eligibility.
- Verify or complete the airport check-in workflow according to the
  final approved process.
- Review check-in status and boarding-pass data.

### Admin

Planned capabilities:

- Manage master data such as airports, airlines, aircraft, cabin
  classes, routes, and additional services.
- Manage flight schedules and fares.
- Manage operational data and relevant user/account records, subject
  to approved permissions.
- Review operational booking/ticket information where authorized.

### Manajemen

Planned capabilities:

- View management dashboard and reports.
- Review sales, revenue, ticket volume, cancellations, refunds, and
  operational performance.
- View airline and route performance.
- View flight occupancy/load factor.
- Use date-range filters where the underlying data supports them.

Do not assume that every role can perform every action. Create a
permission matrix and obtain approval for unclear or sensitive
permissions.

## 8. Functional Scope and User Experience

### Flight search

The customer flight-search experience should support:

- Origin airport.
- Destination airport.
- Departure date.
- Passenger count.
- Airline filter.
- Price range.
- Cabin class.
- Departure-time filter.
- Price sorting.

Validate every filter against actual schema fields and available data.
Handle empty results, invalid ranges, and unavailable fares clearly.

### Visual seat map

Use a visual seat map that reflects the aircraft configuration
associated with the selected flight.

The UI should distinguish at least:

- Available seats.
- Occupied/sold seats.
- Unavailable seats.

The server/database must be authoritative. Never rely only on frontend
state to reserve or sell a seat. Handle concurrent booking attempts
safely and respect the existing seat, aircraft, cabin-class,
active-ticket, and quota rules.

### Booking and additional services

Implement booking and passenger flows based on the report and approved
database rules. Preserve historical transaction values such as fare,
baggage allowance, additional-service price, and weight snapshots where
the schema supports them.

### Simulated payment

There is no real payment gateway in the current scope.

Before implementing the payment simulation:

1.  Audit the `pembayaran` and `pemesanan` tables.
2.  Review the report's payment business rules.
3.  Identify supported status values and retry behavior.
4.  Propose a simulation flow, including success/failure/expiry only if
    consistent with the model.
5.  Explain how duplicate or repeated payment actions are prevented.
6.  Obtain approval for any change to business rules or schema.

Do not claim a real payment has occurred. Label the feature clearly as
an academic simulation.

### Cancellation and refund

Follow the report's cancellation/refund rules as the baseline.
Antigravity may identify edge cases and suggest improvements, but any
business-rule change requires explanation and approval.

The implementation must respect, at minimum, the audited rules around
cancelled-ticket eligibility, payment-to-booking association, refund
accumulation limits, processing status/timestamps, and seat availability
restoration. Derive the exact behavior from the report and current SQL;
do not invent missing policy details.

### Check-in and boarding pass

The intended experience includes:

- Online check-in initiated by an eligible customer.
- Airport-side verification/workflow for Petugas Check-in.
- Server-side eligibility validation.
- Check-in timestamp and unique boarding-pass code, in line with the
  report/schema.
- Boarding pass displayed in the application.
- Boarding pass downloadable/printable as PDF.

Audit the current check-in rules and data model before implementing the
detailed process. Do not issue a boarding pass for an ineligible or
unconfirmed ticket.

### Notifications

In-app notifications are the initial scope. Potential events include
booking/payment status changes, cancellation/refund updates, and
check-in status.

Email notifications are optional future work and are not required for
the first implementation. Keep the design extensible without integrating
an email provider now.

## 9. Management Dashboard and Reporting

The Management dashboard should aim to provide:

- Total bookings.
- Total revenue.
- Tickets sold.
- Cancellations and refunds.
- Revenue trend chart.
- Booking trend chart.
- Airline performance.
- Most popular routes.
- Flight occupancy/load factor.

For every metric:

- Define the calculation precisely.
- Identify the source tables and relationships.
- Define date boundaries and status inclusion/exclusion.
- Avoid double-counting bookings, tickets, payments, or refunds.
- Use actual database data; never use hardcoded demo values in
  production-facing charts.
- Clearly label empty or unavailable metrics.

Audit whether the existing schema supports each metric. If a metric
requires new data or a schema change, explain and request approval.

## 10. UI/UX and FlySha Reference

FlySha is the UI/UX reference, not the product template.

The developer will make the FlySha repository available/open as a
reference while Antigravity works on AeroTiket. Inspect the available
source files and running interface where possible. Do not assume the
repository's framework or dependencies without inspection.

### Design approach

Use the relevant FlySha design system and visual language, including:

- Color palette and semantic color usage.
- Typography and type hierarchy.
- Spacing scale.
- Border radius, shadows, and surface treatment.
- Buttons, inputs, cards, tables, badges, dialogs, and navigation
  patterns.
- Interaction feedback and micro-interactions.
- Responsive layout principles.

Then design AeroTiket-specific information architecture and workflows.
Do not copy unrelated FlySha pages or features. Do not modify the FlySha
project.

### Responsive behavior

All screen sizes have equal priority from the beginning:

- Mobile.
- Tablet.
- Desktop.

Do not merely shrink desktop layouts. Adapt navigation, tables, forms,
seat maps, dashboards, and content hierarchy to each viewport. Test
representative viewport sizes for every vertical slice.

### Language

The user-facing application language is **Bahasa Indonesia**.

Use Bahasa Indonesia for navigation, page content, forms, notifications,
validation messages, and user-facing errors. Keep code identifiers,
function names, database identifiers, and technical documentation in
English where appropriate and consistent.

## 11. Frontend State, Data Fetching, and Dependencies

Do not select libraries merely because they are popular.

### State management

Audit FlySha's patterns and AeroTiket's needs. Distinguish:

- Local component state.
- Shared/global client state.
- Server state and cached remote data.

Recommend a state-management approach and explain why it is needed
before adding a dependency.

### Data fetching

Evaluate native `fetch` versus Axios based on the actual Next.js/Express
architecture. Account for:

- Loading states.
- Error states.
- Empty states.
- Caching and revalidation.
- Authentication headers.
- Request cancellation where appropriate.
- Avoiding duplicate or unnecessary requests.
- Consistent API error handling.

Document the selected pattern and use it consistently.

### Styling and component libraries

Audit FlySha first. Prioritize relevant existing design patterns and
libraries. Recommend additional libraries only when there is a clear
benefit, compatibility rationale, and maintenance consideration. Avoid
unnecessary dependencies and overengineering.

## 12. REST API Standards and Documentation

Use REST API with JSON.

The API should have:

- Consistent success and error response shapes.
- Appropriate HTTP status codes.
- Centralized error handling.
- Request validation.
- Pagination where collections can grow.
- Filtering and sorting where relevant.
- JWT authentication middleware.
- Role-based authorization middleware.
- Clear API versioning strategy if justified.
- Swagger/OpenAPI documentation and Swagger UI.

Document endpoint method, path, purpose, authentication, required role,
request schema, response schema, status codes, and common errors.

Keep API contracts aligned with frontend types and backend validators.
Do not expose internal stack traces or sensitive database details to
clients.

## 13. Security Requirements

Apply comprehensive, proportionate security throughout development.

Expected controls include:

- Password hashing.
- JWT verification, expiry, and token lifecycle management.
- Backend-enforced RBAC.
- Rate limiting.
- Brute-force protection for authentication.
- Helmet and secure HTTP headers.
- Explicit CORS allowlist for local development.
- Input validation and safe error responses.
- Parameterized SQL queries.
- Protection against unauthorized object access/IDOR.
- Secure handling of uploaded files if uploads are approved.
- Audit logs for important administrative and transactional actions.
- No secrets in source control.
- `.env.example` with placeholders only.
- `.gitignore` for environment files, build output, dependencies, and
  local artifacts.
- Security tests for authentication, authorization, and sensitive
  endpoints.

Audit the required audit-log fields and retention implications before
adding schema objects. Do not log sensitive identity documents,
passwords, or tokens.

## 14. Environment Configuration

Use separate development and production configuration conventions even
though the current deployment target is local-only.

Requirements:

- `.env.example` documents required variables with safe placeholders.
- Actual `.env` files remain untracked.
- Validate required environment variables at application startup.
- Never hardcode credentials, secrets, or machine-specific paths.
- Document local PostgreSQL connection settings without assuming the
  user's password or exact port.
- Keep frontend-exposed variables separate from backend secrets.
- Document local CORS and API base URL configuration.

## 15. Local Runtime and Cost Constraint

**The current project must run locally and incur no hosting/service
costs.**

Expected local setup (ports are proposed defaults and may be changed
after checking availability):

Service Proposed local address

---

Next.js frontend `http://localhost:3000`
Express backend `http://localhost:5000`
PostgreSQL `localhost:5432` (or the developer's configured port)
Swagger UI A documented local backend route

Use PostgreSQL installed locally and manage it with pgAdmin 4.

No Vercel, Render, Railway, hosted PostgreSQL, paid domain, or paid
file-storage integration is part of the current implementation. Do not
sign up for, activate, or configure paid services.

The architecture should remain reasonably portable for a possible future
deployment, but production deployment is explicitly out of scope unless
the developer later requests it.

### File storage

First audit whether AeroTiket actually needs uploaded files. Distinguish
public assets from private user documents. Recommend a solution that
works locally and does not require a paid service. Explain limitations
and security implications before implementing uploads or integrating
storage providers. Do not introduce paid cloud storage without explicit
approval.

## 16. Testing Strategy

Testing must be comprehensive and continuous, not postponed until the
end.

Required test areas:

1.  **Unit tests** --- utilities, validators, and isolated business
    logic.
2.  **Integration tests** --- services, repositories, and database
    interactions.
3.  **API tests** --- endpoint contracts, status codes, validation,
    authentication, and authorization.
4.  **Database tests** --- constraints, indexes, triggers, transactions,
    and rollback behavior.
5.  **Business-rule tests** --- BR-01 through BR-29 from the report.
6.  **Frontend tests** --- important components, forms, state
    transitions, and error/empty/loading states.
7.  **Manual browser tests** --- complete user journeys and responsive
    behavior.
8.  **Security tests** --- role boundaries, unauthorized access, invalid
    tokens, brute-force/rate limits, and sensitive-data handling.

Create a traceability matrix connecting each BR/KF requirement to
implementation location and test case.

### Important database/business-rule scenarios

Explicitly include tests for:

- Aircraft schedule overlap (BR-04).
- Flight arrival after departure (BR-05).
- Fare uniqueness and non-negative fare/quota (BR-06/07).
- Booking and ticket relationships (BR-08/09).
- No duplicate active seat assignment (BR-10).
- Seat belongs to the flight's aircraft and cabin class (BR-11).
- Fare quota is not exceeded, including concurrent attempts (BR-12).
- Additional service association and transaction snapshots (BR-13/19).
- Payment retries and paid-booking consistency (BR-14).
- Uniqueness rules (BR-15).
- Ticket issuance only after successful payment and seat release on
  cancellation (BR-16).
- Identity document types and uniqueness (BR-17).
- Free baggage allowances and additional baggage snapshots (BR-18/19).
- Terminal/gate may be unset until assigned (BR-20).
- Check-in timestamp and boarding-pass requirements (BR-21/22).
- Refund eligibility and payment association (BR-23).
- Refund total limit (BR-24).
- Refund processing timestamp/status consistency (BR-25).
- Flight number format (BR-26).
- Six-character uppercase alphanumeric PNR (BR-27).
- Exactly 13 numeric digits for ticket number (BR-28).
- Seat number format (BR-29).

Use isolated test data and transactions/rollback where appropriate. Do
not run tests that modify the developer's real data without a safe test
database or explicit approval.

## 17. Development Workflow: Vertical Slice

Use a **Vertical Slice** approach: implement each approved feature
end-to-end across database access, backend API, frontend UI, validation,
and tests.

Do not build all backend modules first and leave the frontend for later.
Do not start the next slice until the current slice has been
demonstrated, tested, documented, and reviewed with the developer.

### Required pre-development planning

Before writing implementation code:

1.  Inspect the workspace and all source files.
2.  Complete the database/schema/seed audit.
3.  Complete the role/authentication gap analysis.
4.  Audit FlySha's design system and relevant components.
5.  Create a dependency graph between features.
6.  Create a roadmap ordered by technical dependencies.
7.  Identify blockers, assumptions, risks, and decisions requiring
    approval.
8.  Present the plan and wait for approval before starting development.

Use dependency-based ordering, not an arbitrary chapter order. Do not
assume a particular slice order until the audit and dependency graph are
complete.

### Per-slice workflow

For every vertical slice:

1.  State the goal and acceptance criteria.
2.  Identify affected database objects, API routes, frontend
    pages/components, and tests.
3.  Explain important design decisions and dependencies.
4.  Identify whether schema/business-rule/scope approval is required.
5.  Implement only the approved scope.
6.  Run formatting, linting, type-checking, automated tests, and
    relevant manual tests.
7.  Demonstrate the completed flow.
8.  Report files changed, behavior implemented, test results, known
    limitations, and follow-up items.
9.  Wait for developer review/approval before proceeding to the next
    slice.

## 18. Antigravity Autonomy and Approval Boundaries

Use **controlled autonomy**.

Antigravity may independently implement, refactor, fix bugs, and add
tests within the approved scope.

Antigravity must obtain explicit approval before:

- Changing database schema, table relationships, constraints, indexes,
  triggers, or stored functions.
- Changing or inventing business rules.
- Adding, removing, or materially changing features/scope.
- Destructive database operations or resets.
- Destructive file operations.
- Adding a paid service, hosted provider, or paid dependency/service
  plan.
- Merging changes into `main`.
- Committing or pushing to GitHub.

For important technical decisions, explain the reason and impact. Do not
ask approval for every harmless local implementation detail; use
judgment within the approved architecture.

Never claim that an action was completed if it was not actually
performed.

## 19. Git and GitHub Workflow

Use feature branches.

- `main` represents the stable version.
- Each vertical slice uses a dedicated feature branch, for example
  `feature/flight-search` or `feature/booking`.
- Bug fixes use `fix/...`.
- Run relevant checks before proposing a merge.
- Show a concise diff/change summary before committing.
- Obtain approval before every commit and push.
- Obtain approval before merging into `main`.
- Never commit `.env`, credentials, tokens, private keys, or other
  secrets.
- Avoid destructive Git commands unless explicitly approved.

The developer manages and approves repository changes; Antigravity may
prepare them.

## 20. Code Quality Standards

Apply professional code-quality practices without overengineering.

- TypeScript strict mode.
- ESLint.
- Prettier.
- Consistent naming and formatting.
- SOLID principles where they improve maintainability.
- Clean code and separation of concerns.
- Reusable components and functions where justified.
- Explicit types; avoid `any` unless there is a documented reason.
- Centralized error handling.
- Automated lint, format-check, type-check, and test scripts.
- Review code quality at the end of every vertical slice.

Prefer understandable code that the developer can learn from and
maintain. Explain important architectural decisions and non-obvious
code.

## 21. Documentation Deliverables

Create and maintain the following documentation.

### Technical README

Include:

- Project overview and architecture.
- Prerequisites.
- Installation.
- npm workspace commands.
- Environment configuration.
- PostgreSQL setup using pgAdmin 4.
- Schema/migration and seed instructions.
- How to run frontend and backend locally.
- Swagger UI location.
- Testing commands.
- Troubleshooting.

### Database documentation

Include:

- Entity/table inventory.
- ERD or relationship overview.
- Keys and constraints.
- Indexes.
- Trigger functions and triggers.
- SQL migrations.
- Business-rule enforcement matrix.
- Known gaps and approved changes.

### API documentation

Maintain Swagger/OpenAPI documentation and a readable endpoint guide.

### User guides

Provide separate guides for:

- Pelanggan.
- Petugas Check-in.
- Admin.
- Manajemen.

### Final project demonstration guide

Include:

- Pre-demo checklist.
- Demo account details sourced from approved seed data.
- Scenario for each role.
- End-to-end booking scenario.
- Simulated payment scenario.
- Cancellation/refund scenario.
- Check-in and boarding-pass scenario.
- Management dashboard scenario.
- Business-rule test scenarios.
- Expected outcomes and troubleshooting.

Never invent demo credentials. Only document credentials that exist in
approved seed data or are explicitly created for the project.

## 22. Dependency Graph and Roadmap Deliverable

Before implementation, create:

- A dependency graph (Mermaid is acceptable).
- A feature roadmap.
- A vertical-slice breakdown.
- Acceptance criteria per slice.
- A testing plan per slice.
- A list of decisions/blockers requiring developer approval.

Present this roadmap to the developer and wait for approval. The
developer has explicitly requested approval before development starts.

## 23. Initial Tasks for Antigravity

When this document is first loaded, **do not immediately start coding**.

Perform only the following initial analysis:

1.  Inspect the AeroTiket workspace and identify the existing
    frontend/backend/database files.
2.  Locate and read the academic report.
3.  Locate and read `query_airport_fp.sql`.
4.  Locate and read `03_airport_data(2).sql`.
5.  Inspect the FlySha reference repository separately; do not modify
    it.
6.  Produce a concise inventory of the current workspace.
7.  Produce a database audit, including all 16 tables, constraints,
    indexes, and trigger functions.
8.  Identify MySQL syntax in the seed file and propose a PostgreSQL
    adaptation plan.
9.  Compare BR-01 through BR-29 against the existing PostgreSQL schema.
10. Audit role/account support for all four roles.
11. Audit FlySha's design system and propose how it maps to AeroTiket.
12. Produce the dependency graph and implementation roadmap.
13. List unresolved decisions, risks, and proposed solutions.
14. Present findings and wait for explicit approval before coding or
    changing the database.

### Final operating principle

**Analyze → report findings → propose → obtain approval → implement one
vertical slice → test → demonstrate → obtain approval → continue.**

Protect the existing SQL and data. Preserve the academic report's
business requirements. Keep the application local and free of hosting
costs. Build AeroTiket as its own product, using FlySha only as the
UI/UX reference.
