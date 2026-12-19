package com.academic.timetable.entity;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "academic_subjects", uniqueConstraints = {
    @UniqueConstraint(name = "uk_subject_class_name", columnNames = {"class_name", "subject_name"})
})
public class AcademicSubject {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "class_name", nullable = false, length = 180)
    private String className;

    @Column(name = "subject_name", nullable = false, length = 120)
    private String name;

    @ElementCollection
    @CollectionTable(name = "subject_faculty_assignments", joinColumns = @JoinColumn(name = "subject_id"))
    @Column(name = "faculty_name", nullable = false, length = 100)
    @OrderColumn(name = "assignment_order")
    private List<String> faculty = new ArrayList<>();

    @Column(name = "weekly_hours", nullable = false)
    private Integer weeklyHours;

    public AcademicSubject() {}

    public Long getId() { return id; }
    public String getClassName() { return className; }
    public void setClassName(String className) {
        if (className == null || className.isBlank()) throw new IllegalArgumentException("Class is required.");
        String value = className.trim();
        if (value.length() > 180) throw new IllegalArgumentException("Class name cannot exceed 180 characters.");
        this.className = value;
    }
    public String getName() { return name; }
    public void setName(String name) {
        if (name == null || name.isBlank()) throw new IllegalArgumentException("Subject name is required.");
        String value = name.trim();
        if (value.length() > 120) throw new IllegalArgumentException("Subject name cannot exceed 120 characters.");
        this.name = value;
    }
    public List<String> getFaculty() { return faculty; }
    public void setFaculty(List<String> faculty) {
        this.faculty = faculty == null ? new ArrayList<>() : new ArrayList<>(faculty);
    }
    public Integer getWeeklyHours() { return weeklyHours; }
    public void setWeeklyHours(Integer weeklyHours) { this.weeklyHours = weeklyHours; }
}
