
package com.academic.timetable.repository;

import com.academic.timetable.entity.Faculty;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface FacultyRepository extends JpaRepository<Faculty, Long> {

    Optional<Faculty> findByStaffId(String staffId);

    boolean existsByStaffId(String staffId);

    boolean existsByNameIgnoreCase(String name);
}
