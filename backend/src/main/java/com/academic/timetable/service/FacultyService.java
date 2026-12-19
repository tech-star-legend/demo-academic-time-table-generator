
package com.academic.timetable.service;

import com.academic.timetable.entity.Faculty;
import com.academic.timetable.repository.FacultyRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class FacultyService {

    private final FacultyRepository facultyRepository;

    public FacultyService(FacultyRepository facultyRepository) {
        this.facultyRepository = facultyRepository;
    }

    public List<Faculty> getAllFaculty() {
        return facultyRepository.findAll();
    }

    public Faculty getFacultyById(Long id) {
        return facultyRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Faculty not found."));
    }

    @Transactional
    public Faculty addFaculty(Faculty faculty) {

        String staffId = faculty.getStaffId();

        if (facultyRepository.existsByStaffId(staffId)) {
            throw new IllegalArgumentException(
                    "This Staff ID already exists."
            );
        }

        return facultyRepository.save(faculty);
    }

    @Transactional
    public Faculty updateFaculty(Long id, Faculty updatedFaculty) {

        Faculty existingFaculty = getFacultyById(id);

        String newStaffId = updatedFaculty.getStaffId();

        if (facultyRepository.existsByStaffId(newStaffId)
                && !existingFaculty.getStaffId().equals(newStaffId)) {
            throw new IllegalArgumentException(
                    "This Staff ID already exists."
            );
        }

        existingFaculty.setStaffId(newStaffId);
        existingFaculty.setName(updatedFaculty.getName());
        existingFaculty.setDesignation(updatedFaculty.getDesignation());

        return facultyRepository.save(existingFaculty);
    }

    @Transactional
    public void deleteFaculty(Long id) {
        Faculty faculty = getFacultyById(id);
        facultyRepository.delete(faculty);
    }
}
