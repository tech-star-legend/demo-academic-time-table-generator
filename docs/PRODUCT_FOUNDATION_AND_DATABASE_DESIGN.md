# Com SR Infotech — Smart Academic Timetable Planning System
## Product Foundation and Database Design (Draft 0.1)

**Product owner:** Com SR Infotech  
**Initial release:** One institution, one department  
**Long-term direction:** Cloud-based subscription platform for multiple institutions

This document defines the product foundation. It is intentionally a design draft; database migrations and application code should not be created until the scheduling-period rule in the Open Decisions section is confirmed.

## 1. Product direction

The application is a configurable academic timetable planning product. The first deployment will serve one institution and one department, but institution and department names must be stored as data, never hardcoded into application logic.

The long-term product may serve many institutions. Each institution's users and academic records must remain isolated. Subscription billing, self-service tenant onboarding, and multi-institution administration are later phases, not requirements for the first release.

## 2. Recommended architecture

Use a modular monolith:

- Frontend: existing React + TypeScript + Vite application.
- Backend: Java 21 + Spring Boot REST API.
- Database: MySQL 8.
- Schema changes: Flyway versioned migrations.
- Persistence: Spring Data JPA where useful, with explicit service-layer validation.
- Deployment: one web frontend, one backend application, and one managed MySQL database when the product is ready for shared access.

The browser must communicate with the backend API. It must never connect directly to MySQL. Local browser storage may be used only for temporary UI preferences or drafts, not as the authoritative store for institutional records.

Avoid microservices, Kubernetes, Redis, and a separate billing system in the first release.

## 3. Initial scope

The first release covers:

1. Configurable institution and department profile.
2. Academic years, semesters, classes and sections.
3. Faculty directory and designation management.
4. Subject catalogue and class-wise subject offerings.
5. Faculty allocation to subject offerings.
6. Classrooms and classroom attributes.
7. Faculty availability and academic working-period configuration.
8. Draft timetable generation, review and authorised manual adjustments.
9. Hard-constraint validation: no class, faculty or room double-booking; respect availability and weekly subject requirements.
10. Timetable versions, approval state, and PDF/Excel export.

Faculty substitution, payroll, attendance, student information management, fees, and unrelated college ERP features are outside this product's current scope.

## 4. Database design

Use InnoDB, utf8mb4, foreign keys, unique constraints, and indexes for foreign-key and frequently filtered columns. Store timestamps consistently in UTC; display them in the institution's configured timezone.

### Core tables

| Table | Purpose | Important relationships |
|---|---|---|
| institutions | Configurable institution profile | Parent of departments and tenant-owned records |
| departments | Department profile | Belongs to an institution |
| users | Login identity and account status | Belongs to an institution; may have department scope |
| roles | Role definitions | Used through user-role assignments |
| user_roles | User permissions | Joins users and roles |
| academic_years | Academic year and active status | Belongs to an institution |
| semesters | Semester/term definitions | Belongs to an academic year |
| classes | Class, programme, semester and section | Belongs to a department and academic year |
| faculty | Staff profile and designation | Belongs to a department |
| subjects | Reusable subject catalogue | Belongs to a department |
| class_subjects | Subject offering for a particular class and academic year | Joins class and subject; stores weekly hours |
| subject_faculty | Faculty assigned to an offering | Joins class_subjects and faculty |
| classrooms | Rooms, capacity and room type | Belongs to an institution |
| academic_periods | Day/period sequence and start/end times | Belongs to an institution's timetable configuration |
| faculty_availability | Faculty availability by day and period | References faculty and academic periods |
| timetables | Draft/published timetable version and status | Belongs to an academic year/department |
| timetable_entries | One scheduled class-period assignment | References timetable, class offering, faculty, room and period |
| audit_log | Important administrative changes | Records actor, action, entity and timestamp |

### Important relationships and constraints

- institutions → departments is one-to-many.
- departments → classes and faculty is one-to-many.
- subjects are reusable catalogue records; class_subjects records the actual class-specific offering and its required weekly hours.
- class_subjects ↔ faculty is many-to-many through subject_faculty.
- A subject offering's weekly hours are the total required periods for that class, not multiplied by the number of assigned faculty.
- A timetable entry represents one class in one configured period, with one subject offering, one assigned faculty member and one room. If team-teaching in a single period is later required, model it explicitly rather than duplicating the class-period entry.
- Prevent duplicate class-period entries within a timetable. Validate faculty-period and room-period collisions in the service layer and, where practical, with supporting database constraints.
- Use soft deactivation (active/archived_at) for important master records referenced by historical timetables. Do not physically delete records that are needed for history.
- Every tenant-owned record must be scoped to its institution, directly or through a validated parent relationship. The API must derive institution access from the authenticated user, not trust an arbitrary institution ID supplied by the browser.
- For the first release, create one institution and one department through setup/configuration. Do not build self-service tenant registration yet.

## 5. Faculty identifier

Generate faculty IDs in the backend, not in the browser.

- Keep an internal numeric primary key.
- Generate a public identifier in the format BHC-STE-00001 (minimum five-digit padding).
- Enforce a unique database constraint on the public identifier.
- Never reuse an identifier after a faculty record is deactivated or deleted.
- Do not rely on the display name as an identifier.
- The prefix should be configurable in product settings in a later release; the initial default can remain BHC-STE.

## 6. Timetable versioning and manual overrides

A timetable should have a lifecycle such as DRAFT, UNDER_REVIEW, APPROVED, and ARCHIVED.

- Generating a timetable creates a draft version.
- Manual edits must pass hard-constraint validation.
- An administrator's locked assignment is treated as a priority during repair.
- Repairs should preserve locked and unaffected assignments where possible.
- If no valid repair exists, report the conflict; never silently save an invalid timetable.
- Keep previous versions and record who made important changes.

## 7. Security and operational requirements

- Passwords must be securely hashed by the backend; never store plaintext passwords.
- Enforce role-based access on the server.
- Keep database credentials outside source control in environment variables or a secret manager.
- Use HTTPS in hosted environments.
- Back up the database automatically and test restoration before relying on backups.
- Keep development and production databases separate.
- Use Flyway migrations so every environment can be brought to the same schema version.
- Do not expose database ports publicly.

## 8. Development sequence

1. Confirm academic timetable periods and weekly workload rules.
2. Review and approve the logical schema.
3. Add MySQL configuration and Flyway baseline migrations.
4. Implement institution/department setup and health checks.
5. Implement faculty, class and subject APIs with validation and tests.
6. Connect the React screens to APIs and remove browser storage as the source of truth for business data.
7. Add rooms, availability and timetable versioning.
8. Implement and test the scheduling engine.
9. Add exports, deployment, backups and operational monitoring.

## 9. Open decision — weekly periods

The existing requirements contain a conflict that must be resolved before timetable tables, period definitions, or scheduling rules are finalised:

- The described weekly grid has five days (Monday–Friday) and five teaching periods per day: 25 periods per week.
- The class workload requirement says 30 periods per week.
- The break between the third and fourth periods is not displayed as a teaching period.

Please confirm whether the real timetable is 25 or 30 teaching periods per week, and whether there are six teaching periods on any/all days. The database should store configurable periods rather than hardcode five, but the default configuration and validation rules depend on this answer.

## 10. Current repository note

The existing frontend is a prototype and currently uses browser-local persistence. The repository also contains a prior Spring Boot backend skeleton configured for SQLite. This design proposes MySQL + Flyway as the product database direction; do not assume the existing SQLite backend is already converted or production-ready. Preserve the current UI while the backend and database are rebuilt deliberately.
