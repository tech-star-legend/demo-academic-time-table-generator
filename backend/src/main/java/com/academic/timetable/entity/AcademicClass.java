package com.academic.timetable.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "academic_classes")
public class AcademicClass {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 180)
    private String className;

    public AcademicClass() {}
    public AcademicClass(String className) { setClassName(className); }
    public Long getId() { return id; }
    public String getClassName() { return className; }

    public void setClassName(String className) {
        if (className == null || className.isBlank()) {
            throw new IllegalArgumentException("Class name is required.");
        }
        String normalized = className.trim().replaceAll("\\s+", " ");
        if (normalized.length() > 180) {
            throw new IllegalArgumentException("Class name cannot exceed 180 characters.");
        }
        this.className = normalized;
    }
}
