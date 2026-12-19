package com.academic.timetable.service;

import com.academic.timetable.entity.AcademicSubject;
import com.academic.timetable.repository.AcademicClassRepository;
import com.academic.timetable.repository.AcademicSubjectRepository;
import com.academic.timetable.repository.FacultyRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.NoSuchElementException;

@Service
public class AcademicSubjectService {
    private final AcademicSubjectRepository subjectRepository;
    private final AcademicClassRepository classRepository;
    private final FacultyRepository facultyRepository;

    public AcademicSubjectService(AcademicSubjectRepository subjectRepository,
                                  AcademicClassRepository classRepository,
                                  FacultyRepository facultyRepository) {
        this.subjectRepository = subjectRepository;
        this.classRepository = classRepository;
        this.facultyRepository = facultyRepository;
    }

    public List<AcademicSubject> getAllSubjects() { return subjectRepository.findAll(); }

    public AcademicSubject getSubjectById(Long id) {
        return subjectRepository.findById(id)
            .orElseThrow(() -> new NoSuchElementException("Subject record not found."));
    }

    @Transactional
    public AcademicSubject addSubject(AcademicSubject subject) {
        validate(subject);
        if (subjectRepository.existsByClassNameIgnoreCaseAndNameIgnoreCase(subject.getClassName(), subject.getName())) {
            throw new IllegalStateException("This subject is already registered for the selected class.");
        }
        validateClassLoad(subject, null);
        return subjectRepository.save(subject);
    }

    @Transactional
    public AcademicSubject updateSubject(Long id, AcademicSubject updated) {
        validate(updated);
        AcademicSubject existing = getSubjectById(id);
        if (subjectRepository.existsByClassNameIgnoreCaseAndNameIgnoreCase(updated.getClassName(), updated.getName())
                && !(existing.getClassName().equalsIgnoreCase(updated.getClassName())
                && existing.getName().equalsIgnoreCase(updated.getName()))) {
            throw new IllegalStateException("This subject is already registered for the selected class.");
        }
        validateClassLoad(updated, id);
        existing.setClassName(updated.getClassName());
        existing.setName(updated.getName());
        existing.setFaculty(updated.getFaculty());
        existing.setWeeklyHours(updated.getWeeklyHours());
        return subjectRepository.save(existing);
    }

    @Transactional
    public void deleteSubject(Long id) { subjectRepository.delete(getSubjectById(id)); }

    @Transactional
    public void deleteAllSubjects() { subjectRepository.deleteAllInBatch(); }

    @Transactional
    public void renameClass(String oldName, String newName) {
        List<AcademicSubject> records = subjectRepository.findByClassNameIgnoreCase(oldName);
        for (AcademicSubject record : records) record.setClassName(newName);
        subjectRepository.saveAll(records);
    }

    @Transactional
    public void deleteByClassName(String className) {
        subjectRepository.deleteByClassNameIgnoreCase(className);
    }

    @Transactional
    public void renameFaculty(String oldName, String newName) {
        List<AcademicSubject> records = subjectRepository.findAll();
        for (AcademicSubject record : records) {
            List<String> assigned = record.getFaculty().stream()
                .map(name -> name.equals(oldName) ? newName : name).toList();
            record.setFaculty(assigned);
        }
        subjectRepository.saveAll(records);
    }

    @Transactional
    public void removeFaculty(String name) {
        List<AcademicSubject> records = subjectRepository.findAll();
        for (AcademicSubject record : records) {
            record.setFaculty(record.getFaculty().stream().filter(staff -> !staff.equals(name)).toList());
        }
        subjectRepository.saveAll(records);
    }

    private void validate(AcademicSubject subject) {
        if (subject == null) throw new IllegalArgumentException("Subject details are required.");
        if (subject.getClassName() == null || subject.getClassName().isBlank()) throw new IllegalArgumentException("Class is required.");
        if (subject.getName() == null || subject.getName().isBlank()) throw new IllegalArgumentException("Subject name is required.");
        if (subject.getWeeklyHours() == null || subject.getWeeklyHours() < 1 || subject.getWeeklyHours() > 30) {
            throw new IllegalArgumentException("Weekly hours must be between 1 and 30.");
        }
        if (subject.getFaculty() == null || subject.getFaculty().isEmpty()) throw new IllegalArgumentException("At least one faculty member must be assigned.");
        if (subject.getFaculty().stream().anyMatch(name -> name == null || name.isBlank())) throw new IllegalArgumentException("Every faculty selection must be completed.");
        if (subject.getFaculty().stream().distinct().count() != subject.getFaculty().size()) throw new IllegalArgumentException("Each faculty member can be assigned only once.");
        if (subject.getFaculty().size() > subject.getWeeklyHours()) throw new IllegalArgumentException("The number of assigned faculty members cannot exceed weekly hours.");
        if (subject.getFaculty().stream().anyMatch(name -> name.length() > 100)) throw new IllegalArgumentException("Faculty name cannot exceed 100 characters.");
        if (!classRepository.existsByClassNameIgnoreCase(subject.getClassName())) throw new IllegalArgumentException("Select a class that exists in the academic database.");
        for (String name : subject.getFaculty()) {
            if (!facultyRepository.existsByNameIgnoreCase(name)) throw new IllegalArgumentException("Assigned faculty member does not exist: " + name);
        }
    }

    private void validateClassLoad(AcademicSubject subject, Long excludingId) {
        int current = subjectRepository.findByClassNameIgnoreCase(subject.getClassName()).stream()
            .filter(item -> excludingId == null || !item.getId().equals(excludingId))
            .mapToInt(AcademicSubject::getWeeklyHours).sum();
        if (current + subject.getWeeklyHours() > 30) {
            throw new IllegalStateException("This class has only " + (30 - current) + " weekly period(s) remaining. A class cannot exceed 30 periods in total.");
        }
    }
}
