package com.academic.timetable.service;

import com.academic.timetable.entity.AcademicClass;
import com.academic.timetable.repository.AcademicClassRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.NoSuchElementException;

@Service
public class AcademicClassService implements CommandLineRunner {
    private final AcademicClassRepository classRepository;
    private final AcademicSubjectService subjectService;
    private static final List<String> DEFAULT_CLASSES = List.of(
        "Computer Science · Semester V · Section A",
        "Information Technology · Semester V · Section A",
        "Computer Science · Semester III · Section A",
        "Computer Science · Semester III · Section B",
        "Information Technology · Semester III · Section A",
        "Computer Applications · Semester V · Section A",
        "Computer Science · Semester I · Section A",
        "Information Technology · Semester I · Section A"
    );

    public AcademicClassService(AcademicClassRepository classRepository, AcademicSubjectService subjectService) {
        this.classRepository = classRepository;
        this.subjectService = subjectService;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (classRepository.count() == 0) {
            classRepository.saveAll(DEFAULT_CLASSES.stream().map(AcademicClass::new).toList());
        }
    }

    public List<AcademicClass> getAllClasses() { return classRepository.findAll(); }

    public AcademicClass getClassById(Long id) {
        return classRepository.findById(id)
            .orElseThrow(() -> new NoSuchElementException("Class record not found."));
    }

    @Transactional
    public AcademicClass addClass(AcademicClass academicClass) {
        validate(academicClass);
        if (classRepository.existsByClassNameIgnoreCase(academicClass.getClassName())) {
            throw new IllegalStateException("This class already exists.");
        }
        return classRepository.save(academicClass);
    }

    @Transactional
    public AcademicClass updateClass(Long id, AcademicClass updatedClass) {
        validate(updatedClass);
        AcademicClass existing = getClassById(id);
        String oldName = existing.getClassName();
        String newName = updatedClass.getClassName();
        if (!oldName.equalsIgnoreCase(newName) && classRepository.existsByClassNameIgnoreCase(newName)) {
            throw new IllegalStateException("This class already exists.");
        }
        existing.setClassName(newName);
        AcademicClass saved = classRepository.save(existing);
        if (!oldName.equals(newName)) subjectService.renameClass(oldName, newName);
        return saved;
    }

    @Transactional
    public List<AcademicClass> importClasses(List<String> names) {
        if (names == null) throw new IllegalArgumentException("Class import data is required.");
        return names.stream().filter(name -> name != null && !name.isBlank())
            .map(String::trim).distinct()
            .filter(name -> !classRepository.existsByClassNameIgnoreCase(name))
            .map(AcademicClass::new).map(classRepository::save).toList();
    }

    @Transactional
    public void deleteClass(Long id) {
        AcademicClass record = getClassById(id);
        subjectService.deleteByClassName(record.getClassName());
        classRepository.delete(record);
    }

    @Transactional
    public void deleteAllClasses() {
        subjectService.deleteAllSubjects();
        classRepository.deleteAllInBatch();
    }

    private void validate(AcademicClass academicClass) {
        if (academicClass == null || academicClass.getClassName() == null
                || academicClass.getClassName().isBlank()) {
            throw new IllegalArgumentException("Class name is required.");
        }
        if (academicClass.getClassName().trim().length() > 180) {
            throw new IllegalArgumentException("Class name cannot exceed 180 characters.");
        }
    }
}
