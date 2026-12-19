package com.academic.timetable.repository;

import com.academic.timetable.entity.AcademicClass;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AcademicClassRepository extends JpaRepository<AcademicClass, Long> {
    boolean existsByClassNameIgnoreCase(String className);
}
