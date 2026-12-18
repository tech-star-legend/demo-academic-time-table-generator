# Smart Academic Timetable Planning System — Demo

A development prototype for a department-level academic timetable planning application.

## Development approach

This repository is the **demo/prototype** repository. The original final-year project repository, `smart-academic-timetable`, remains separate.

The project is being developed frontend-first:
1. Build the complete React + TypeScript interface with realistic mock data.
2. Define and implement the Java 21 + Spring Boot backend and MySQL persistence.
3. Implement timetable generation, hard-constraint validation, and dynamic re-optimisation.
4. Connect the frontend to the backend and verify end-to-end workflows.

## Planned stack

- Frontend: React, TypeScript, Vite, Bootstrap, Lucide React
- Backend: Java 21, Spring Boot, Spring Data JPA
- Database: MySQL
- Scheduling: Timefold Solver (to be validated during implementation)
- Exports: Apache PDFBox and Apache POI

## Core capabilities

- Department, class, faculty, subject, classroom, availability, and academic configuration management
- Semi-automatic timetable generation with administrator review
- Class-wise, faculty-wise, and room-wise timetable views
- Hard-constraint conflict detection and soft-preference optimisation
- Administrator overrides with automatic re-optimisation of affected assignments
- Locking approved timetable entries, revision history, and before/after comparison
- PDF and Excel exports

An administrator override must be treated as a priority decision during repair. The system should preserve hard constraints, minimise unnecessary changes, and explain any affected assignments. If no valid arrangement exists, it must report the conflict rather than silently accept an invalid timetable.

## Local development

Frontend instructions will be added with the initial application scaffold.

## Project status

Initial repository setup. The frontend dashboard and navigation are the first implementation milestone.
