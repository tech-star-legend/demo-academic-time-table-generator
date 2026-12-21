# Com SR Infotech — Smart Academic Timetable Planning System
## Product Foundation and Database Design (Draft 0.2)

**Product owner:** Com SR Infotech  
**Initial release:** One institution, one department  
**Long-term direction:** Cloud-based subscription platform for multiple institutions

This document defines the product foundation and the confirmed Day Order scheduling model. It is a logical design for review; database migrations and application changes should follow only after the schema is approved.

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
7. Faculty availability and Day Order/period configuration.
8. Calendar management, including working days and holidays.
9. Draft timetable generation, review and authorised manual adjustments.
10. Hard-constraint validation: no class, faculty or room double-booking; respect availability and required periods per complete six-Day-Order cycle.
11. Timetable versions, approval state, and PDF/Excel export.

Faculty substitution, payroll, attendance, student information management, fees, and unrelated college ERP features are outside this product's current scope.

## 4. Confirmed scheduling model

### 4.1 Day Order cycle

The institution follows a repeating sequence of **Day Order 1, Day Order 2, Day Order 3, Day Order 4, Day Order 5, and Day Order 6**. This sequence is independent of weekday names and calendar weeks.

- Every working academic day receives the next Day Order in sequence.
- After Day Order 6, the next working day receives Day Order 1.
- A holiday does not consume or advance a Day Order.
- The next working day after one or more holidays resumes with the next pending Day Order.
- Saturday is not inherently a working day or a holiday. Its status is set on the academic calendar like any other date.
- The calendar must not assume that all Saturdays are holidays or that all Saturdays are working days.
- The weekday name (Monday, Tuesday, etc.) is descriptive calendar information only. It does not determine the Day Order.

**Example:** If Friday is Day Order 5 and Saturday is marked as a holiday, Monday is Day Order 6. If Saturday, Sunday and Monday are holidays, Tuesday is still Day Order 6. The sequence advances only when a working day occurs.

The six Day Orders are reusable timetable templates. The calendar maps actual dates to those templates. A holiday date has no Day Order assignment. The system should preserve date-to-Day-Order assignments once academic dates have been published/used, and record authorised corrections in the audit log.

### 4.2 Teaching periods in each Day Order

The initial configuration contains five teaching periods for each of the six Day Orders, for **30 teaching periods in one complete six-Day-Order cycle**. This is not a weekly-period definition.

| Sequence | Label | Start | End | Type |
|---:|---|---|---|---|
| 1 | H1 | 01:30 PM | 02:25 PM | Teaching |
| 2 | H2 | 02:25 PM | 03:20 PM | Teaching |
| 3 | H3 | 03:20 PM | 04:15 PM | Teaching |
| — | Break | 04:15 PM | 04:30 PM | Non-teaching interval |
| 4 | H4 | 04:30 PM | 05:20 PM | Teaching |
| 5 | H5 | 05:20 PM | 06:10 PM | Teaching |

The break is not a teaching period, must not receive timetable assignments, and must not appear as a timetable cell. The initial times are configuration data, not hardcoded constants. The data model should permit different period times or non-teaching intervals for different Day Orders if the institution later requires that flexibility.

### 4.3 Workload and availability meaning

- A class's subject requirement is measured in periods per complete six-Day-Order cycle, not periods per Monday–Sunday week.
- The initial class capacity is five teaching periods × six Day Orders = 30 teaching slots per complete cycle.
- Subject hours/periods are total class requirements. Assigning multiple faculty members to one subject offering does not multiply the required period count.
- Recurring faculty availability is expressed against Day Order and teaching period, not weekday name.
- Date-specific exceptions may be recorded separately if a future requirement needs them; they must not alter the reusable Day Order template.

## 5. Database design

Use InnoDB, utf8mb4, foreign keys, unique constraints, and indexes for foreign-key and frequently filtered columns. Store timestamps consistently in UTC; display them in the institution's configured timezone. Store academic calendar dates as local institution dates.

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
| class_subjects | Subject offering for a particular class and academic year | Joins class and subject; stores required periods per Day Order cycle |
| subject_faculty | Faculty assigned to an offering | Joins class_subjects and faculty |
| classrooms | Rooms, capacity and room type | Belongs to an institution |
| timetable_configs | Versioned/configurable scheduling calendar and cycle settings | Belongs to an institution and optionally department |
| day_orders | The six reusable Day Order definitions (1–6) | Belongs to a timetable configuration |
| period_definitions | Teaching periods and non-teaching intervals for a Day Order | Belongs to a day_order; stores sequence, label, start/end and teaching flag |
| calendar_days | Actual local dates, holiday/working status and assigned Day Order | Belongs to a timetable configuration; Day Order is null for holidays |
| faculty_availability | Recurring faculty availability by Day Order and teaching period | References faculty and period_definitions |
| timetables | Draft/published timetable version and status | Belongs to an academic year/department/configuration |
| timetable_entries | One scheduled class-period assignment | References timetable, class offering, faculty, room and a teaching period |
| audit_log | Important administrative changes | Records actor, action, entity and timestamp |

### Important relationships and constraints

- institutions → departments is one-to-many.
- departments → classes and faculty is one-to-many.
- subjects are reusable catalogue records; class_subjects records the actual class-specific offering and its required periods per complete Day Order cycle.
- class_subjects ↔ faculty is many-to-many through subject_faculty.
- A subject offering's required periods are the total required class periods per cycle, not multiplied by the number of assigned faculty.
- Each timetable configuration defines the Day Order cycle and its calendar. The initial configuration has six Day Orders.
- Each Day Order owns its ordered period definitions. The initial configuration has five teaching periods and one non-teaching break interval per Day Order.
- calendar_days records the institution's actual date-by-date calendar. A working date references exactly one Day Order; a holiday has no Day Order. Enforce unique (timetable_config, calendar_date).
- Day Order progression must be assigned transactionally: the next working date receives the next order after the previous working date, wrapping from 6 to 1. Holiday dates do not advance the sequence. If a date is edited or backfilled, recalculate affected future mappings carefully and preserve an audit trail.
- Do not derive a date's Day Order from its weekday, ISO week number, or a simple Monday-to-Saturday formula.
- A timetable entry represents one class in one teaching period, with one subject offering, one assigned faculty member and one room. Non-teaching intervals cannot receive timetable entries. If team-teaching in a single period is later required, model it explicitly rather than duplicating the class-period entry.
- Prevent duplicate class-period entries within a timetable. Validate faculty-period and room-period collisions in the service layer and, where practical, with supporting database constraints.
- Faculty availability references the recurring Day Order/period combination. It does not use Monday, Tuesday, etc. as the recurring key.
- A class's total scheduled teaching periods across all six Day Orders must match its configured subject requirements and fit within its available teaching slots.
- Use soft deactivation (active/archived_at) for important master records referenced by historical timetables. Do not physically delete records that are needed for history.
- Every tenant-owned record must be scoped to its institution, directly or through a validated parent relationship. The API must derive institution access from the authenticated user, not trust an arbitrary institution ID supplied by the browser.
- For the first release, create one institution and one department through setup/configuration. Do not build self-service tenant registration yet.

## 6. Faculty identifier

Generate faculty IDs in the backend, not in the browser.

- Keep an internal numeric primary key.
- Generate a public identifier in the format BHC-STE-00001 (minimum five-digit padding).
- Enforce a unique database constraint on the public identifier.
- Never reuse an identifier after a faculty record is deactivated or deleted.
- Do not rely on the display name as an identifier.
- The prefix should be configurable in product settings in a later release; the initial default can remain BHC-STE.

## 7. Timetable versioning and manual overrides

A timetable should have a lifecycle such as DRAFT, UNDER_REVIEW, APPROVED, and ARCHIVED.

- Generating a timetable creates a draft version.
- Manual edits must pass hard-constraint validation.
- An administrator's locked assignment is treated as a priority during repair.
- Repairs should preserve locked and unaffected assignments where possible.
- If no valid repair exists, report the conflict; never silently save an invalid timetable.
- Keep previous versions and record who made important changes.
- A timetable template is organised by Day Order and teaching period. The calendar translates actual dates into the appropriate Day Order when displaying a date-specific schedule.

## 8. Security and operational requirements

- Passwords must be securely hashed by the backend; never store plaintext passwords.
- Enforce role-based access on the server.
- Keep database credentials outside source control in environment variables or a secret manager.
- Use HTTPS in hosted environments.
- Back up the database automatically and test restoration before relying on backups.
- Keep development and production databases separate.
- Use Flyway migrations so every environment can be brought to the same schema version.
- Do not expose database ports publicly.

## 9. Development sequence

1. Review and approve the Day Order/calendar model and logical schema.
2. Add MySQL configuration and Flyway baseline migrations.
3. Implement institution/department setup, timetable configuration, Day Orders, period definitions, calendar-day mapping and health checks.
4. Implement faculty, class and subject APIs with validation and tests; represent subject requirements per complete Day Order cycle.
5. Connect the React screens to APIs and remove browser storage as the source of truth for business data.
6. Add rooms, Day Order-based availability and timetable versioning.
7. Implement and test the scheduling engine against Day Order templates and holiday-aware calendar mapping.
8. Add exports, deployment, backups and operational monitoring.

## 10. Current repository note

The existing frontend is a prototype and currently uses browser-local persistence. The repository also contains a prior Spring Boot backend skeleton configured for SQLite. This design proposes MySQL + Flyway as the product database direction; do not assume the existing SQLite backend is already converted or production-ready. Preserve the current UI while the backend and database are rebuilt deliberately.
