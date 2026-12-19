package com.academic.timetable.service;

import com.academic.timetable.entity.Faculty;
import com.academic.timetable.repository.FacultyRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.NoSuchElementException;

@Service
public class FacultyService {
    private final FacultyRepository facultyRepository;
    private final AcademicSubjectService subjectService;

    public FacultyService(FacultyRepository facultyRepository, AcademicSubjectService subjectService) {
        this.facultyRepository = facultyRepository;
        this.subjectService = subjectService;
    }

    public List<Faculty> getAllFaculty() { return facultyRepository.findAll(); }

    public Faculty getFacultyById(Long id) {
        return facultyRepository.findById(id)
            .orElseThrow(() -> new NoSuchElementException("Faculty not found."));
    }

    @Transactional
    public Faculty addFaculty(Faculty faculty) {
        validateFaculty(faculty);
        if (facultyRepository.existsByStaffId(faculty.getStaffId())) throw new IllegalStateException("This Staff ID already exists.");
        return facultyRepository.save(faculty);
    }

    @Transactional
    public Faculty updateFaculty(Long id, Faculty updatedFaculty) {
        validateFaculty(updatedFaculty);
        Faculty existingFaculty = getFacultyById(id);
        String oldName = existingFaculty.getName();
        String newStaffId = updatedFaculty.getStaffId();
        if (facultyRepository.existsByStaffId(newStaffId) && !existingFaculty.getStaffId().equals(newStaffId)) {
            throw new IllegalStateException("This Staff ID already exists.");
        }
        existingFaculty.setStaffId(newStaffId);
        existingFaculty.setName(updatedFaculty.getName().trim());
        existingFaculty.setDesignation(updatedFaculty.getDesignation().trim());
        if (!oldName.equals(existingFaculty.getName())) subjectService.renameFaculty(oldName, existingFaculty.getName());
        return facultyRepository.save(existingFaculty);
    }

    @Transactional
    public void deleteFaculty(Long id) {
        Faculty faculty = getFacultyById(id);
        subjectService.removeFaculty(faculty.getName());
        facultyRepository.delete(faculty);
    }

    private void validateFaculty(Faculty faculty) {
        if (faculty == null) throw new IllegalArgumentException("Faculty details are required.");
        if (faculty.getStaffId() == null || faculty.getStaffId().isBlank()) throw new IllegalArgumentException("Staff ID is required.");
        if (faculty.getName() == null || faculty.getName().isBlank()) throw new IllegalArgumentException("Faculty name is required.");
        if (faculty.getName().trim().length() > 100) throw new IllegalArgumentException("Faculty name cannot exceed 100 characters.");
        if (faculty.getDesignation() == null || faculty.getDesignation().isBlank()) throw new IllegalArgumentException("Designation is required.");
        if (faculty.getDesignation().trim().length() > 80) throw new IllegalArgumentException("Designation cannot exceed 80 characters.");
    }
}
