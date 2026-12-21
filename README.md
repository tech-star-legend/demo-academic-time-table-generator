# Smart Academic Timetable Planning System — Demo

A frontend-first prototype for a department-level academic timetable planning application.

## Repository boundary

This is the **development/demo repository**. The original academic project repository, `smart-academic-timetable`, remains separate.

## Current frontend

- Dashboard and weekly/daily timetable workspace.
- Class directory with add, edit, delete, and spreadsheet import.
- Faculty directory with add, edit, delete, spreadsheet import, and automatically assigned unique IDs in the `BHC-STE-#####` format.
- Automatic browser-local persistence for classes, faculty and IDs, designations, subjects, classrooms, availability, academic settings, and timetable edits. Changes are saved to the browser's local storage as they are made.
- Faculty designations managed separately by the Administration screen.
- Automatic faculty hierarchy: HOD, Associate Professor, Assistant Professor; existing order is preserved within a designation and new staff are appended.
- Subject management with class selection, weekly workload validation, and an add-one-at-a-time staff dropdown workflow.
- Classroom directory management.
- Faculty day-level availability controls.
- Academic year, working-day, and periods-per-day settings.
- Timetable slot editing, locking, sample conflict checks, repair preview, and revert controls.
- Responsive layouts for the workspace screens.

## Important prototype limitations

The frontend currently saves working data automatically in the browser's local storage, so it remains available after refreshes and browser restarts on the same browser profile. This is device/browser-specific storage, not a shared cloud database; data does not automatically synchronise between lab PCs and a personal laptop. Use the same browser profile and device to access the same local data. Clearing browser site data can remove it. Spreadsheet imports are processed in the browser.

The availability screen currently supports day-level availability; period-level availability is a later enhancement. Academic settings are captured in the UI, but the sample timetable grid and sample generator are not yet driven by all configured values.

The current timetable generation and repair demonstrations are prototype logic, not the final department-wide optimisation engine. Production scheduling will require the Java backend, MySQL persistence, and a constraint solver with hard-constraint validation and soft-preference optimisation.

## Planned technology

- Frontend: React, TypeScript, Vite, Bootstrap, Lucide React
- Backend: Java 21, Spring Boot, Spring Data JPA
- Database: MySQL
- Scheduling: Timefold Solver (to be validated during implementation)
- Exports: Apache PDFBox and Apache POI

## Local development

```powershell
cd C:\Workpath\demo-academic-time-table-generator
npm.cmd install
npm.cmd run dev
```

To create a production build:

```powershell
npm.cmd run build
```

## Core scheduling requirements

- Prevent faculty, room, and class double-booking.
- Respect faculty eligibility, availability, room capacity, working days, and weekly subject-hour requirements.
- Treat administrator overrides as priority decisions during timetable repair.
- Preserve locked and unaffected assignments where possible.
- Minimise unnecessary changes and show a preview before applying repairs.
- Report infeasible assignments rather than silently accepting invalid schedules.
- Support class-wise, faculty-wise, and room-wise views and PDF/Excel exports.
