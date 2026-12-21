-- V1: Product foundation and Day Order calendar.
-- Transitional tables retained for the current faculty/class/subject API.
-- They will be tenant-scoped and normalised in a later migration before SaaS rollout.
CREATE TABLE academic_classes (
    id BIGINT NOT NULL AUTO_INCREMENT,
    class_name VARCHAR(180) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_academic_classes_name (class_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE faculties (
    id BIGINT NOT NULL AUTO_INCREMENT,
    staff_id VARCHAR(13) NOT NULL,
    name VARCHAR(100) NOT NULL,
    designation VARCHAR(80) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_faculties_staff_id (staff_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE academic_subjects (
    id BIGINT NOT NULL AUTO_INCREMENT,
    class_name VARCHAR(180) NOT NULL,
    subject_name VARCHAR(120) NOT NULL,
    weekly_hours INT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT chk_subject_cycle_periods CHECK (weekly_hours BETWEEN 1 AND 30),
    UNIQUE KEY uk_subject_class_name (class_name, subject_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE subject_faculty_assignments (
    subject_id BIGINT NOT NULL,
    faculty_name VARCHAR(100) NOT NULL,
    assignment_order INT NOT NULL,
    PRIMARY KEY (subject_id, assignment_order),
    CONSTRAINT fk_subject_faculty_subject FOREIGN KEY (subject_id)
        REFERENCES academic_subjects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE institutions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(200) NOT NULL,
    timezone VARCHAR(80) NOT NULL DEFAULT 'Asia/Kolkata',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_institutions_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE departments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    institution_id BIGINT NOT NULL,
    name VARCHAR(160) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_departments_institution FOREIGN KEY (institution_id) REFERENCES institutions(id),
    UNIQUE KEY uk_department_institution_name (institution_id, name),
    UNIQUE KEY uk_department_id_institution (id, institution_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE timetable_configs (
    id BIGINT NOT NULL AUTO_INCREMENT,
    institution_id BIGINT NOT NULL,
    department_id BIGINT NOT NULL,
    config_name VARCHAR(120) NOT NULL DEFAULT 'Default academic calendar',
    cycle_length TINYINT UNSIGNED NOT NULL DEFAULT 6,
    effective_from DATE NOT NULL,
    effective_to DATE NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_timetable_config_department FOREIGN KEY (department_id, institution_id)
        REFERENCES departments(id, institution_id),
    CONSTRAINT chk_timetable_cycle_length CHECK (cycle_length BETWEEN 1 AND 31),
    CONSTRAINT chk_timetable_effective_dates CHECK (effective_to IS NULL OR effective_to >= effective_from),
    UNIQUE KEY uk_timetable_config_name (department_id, config_name, effective_from),
    UNIQUE KEY uk_timetable_config_id_department (id, department_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE day_orders (
    id BIGINT NOT NULL AUTO_INCREMENT,
    timetable_config_id BIGINT NOT NULL,
    order_number TINYINT UNSIGNED NOT NULL,
    display_name VARCHAR(40) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_day_orders_config FOREIGN KEY (timetable_config_id) REFERENCES timetable_configs(id),
    CONSTRAINT chk_day_order_number CHECK (order_number >= 1),
    UNIQUE KEY uk_day_order_number (timetable_config_id, order_number),
    UNIQUE KEY uk_day_order_id_config (id, timetable_config_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE period_definitions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    day_order_id BIGINT NOT NULL,
    period_number TINYINT UNSIGNED NOT NULL,
    label VARCHAR(30) NOT NULL,
    starts_at TIME NOT NULL,
    ends_at TIME NOT NULL,
    is_teaching_period BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (id),
    CONSTRAINT fk_period_day_order FOREIGN KEY (day_order_id) REFERENCES day_orders(id),
    CONSTRAINT chk_period_time CHECK (ends_at > starts_at),
    UNIQUE KEY uk_period_number_per_day_order (day_order_id, period_number),
    UNIQUE KEY uk_period_id_day_order (id, day_order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE calendar_days (
    id BIGINT NOT NULL AUTO_INCREMENT,
    timetable_config_id BIGINT NOT NULL,
    calendar_date DATE NOT NULL,
    is_working_day BOOLEAN NOT NULL,
    day_order_id BIGINT NULL,
    holiday_name VARCHAR(160) NULL,
    notes VARCHAR(500) NULL,
    assigned_at TIMESTAMP NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_calendar_day_config FOREIGN KEY (timetable_config_id) REFERENCES timetable_configs(id),
    CONSTRAINT fk_calendar_day_order FOREIGN KEY (day_order_id, timetable_config_id)
        REFERENCES day_orders(id, timetable_config_id),
    CONSTRAINT chk_calendar_day_assignment CHECK (
        (is_working_day = TRUE AND day_order_id IS NOT NULL AND holiday_name IS NULL)
        OR (is_working_day = FALSE AND day_order_id IS NULL)
    ),
    UNIQUE KEY uk_calendar_config_date (timetable_config_id, calendar_date),
    KEY idx_calendar_day_order (timetable_config_id, day_order_id, calendar_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE calendar_day_order_audit (
    id BIGINT NOT NULL AUTO_INCREMENT,
    timetable_config_id BIGINT NOT NULL,
    calendar_day_id BIGINT NOT NULL,
    old_day_order_id BIGINT NULL,
    new_day_order_id BIGINT NULL,
    change_reason VARCHAR(500) NOT NULL,
    changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_calendar_audit_config FOREIGN KEY (timetable_config_id) REFERENCES timetable_configs(id),
    CONSTRAINT fk_calendar_audit_day FOREIGN KEY (calendar_day_id) REFERENCES calendar_days(id),
    CONSTRAINT fk_calendar_audit_old_order FOREIGN KEY (old_day_order_id) REFERENCES day_orders(id),
    CONSTRAINT fk_calendar_audit_new_order FOREIGN KEY (new_day_order_id) REFERENCES day_orders(id),
    KEY idx_calendar_audit_day (calendar_day_id, changed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE faculty_day_order_availability (
    id BIGINT NOT NULL AUTO_INCREMENT,
    faculty_id BIGINT NOT NULL,
    day_order_id BIGINT NOT NULL,
    period_definition_id BIGINT NOT NULL,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    notes VARCHAR(300) NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_faculty_availability_faculty FOREIGN KEY (faculty_id) REFERENCES faculties(id),
    CONSTRAINT fk_faculty_availability_day_order FOREIGN KEY (day_order_id) REFERENCES day_orders(id),
    CONSTRAINT fk_faculty_availability_period FOREIGN KEY (period_definition_id, day_order_id)
        REFERENCES period_definitions(id, day_order_id),
    UNIQUE KEY uk_faculty_day_order_period (faculty_id, day_order_id, period_definition_id),
    KEY idx_faculty_availability_faculty (faculty_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
