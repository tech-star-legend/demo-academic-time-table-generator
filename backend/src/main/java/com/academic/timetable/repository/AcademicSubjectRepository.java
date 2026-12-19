package com.academic.timetable.repository;

import com.academic.timetable.entity.AcademicSubject;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AcademicSubjectRepository extends JpaRepository<AcademicSubject, Long> {
    boolean existsByClassNameIgnoreCaseAndNameIgnoreCase(String className, String name);
    List<AcademicSubject> findByClassNameIgnoreCase(String className);
    void deleteByClassNameIgnoreCase(String className);
}
