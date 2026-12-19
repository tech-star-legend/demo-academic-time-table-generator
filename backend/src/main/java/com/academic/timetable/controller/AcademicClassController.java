package com.academic.timetable.controller;

import com.academic.timetable.entity.AcademicClass;
import com.academic.timetable.service.AcademicClassService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/classes")
@CrossOrigin(origins = "http://localhost:5173")
public class AcademicClassController {
    private final AcademicClassService classService;

    public AcademicClassController(AcademicClassService classService) {
        this.classService = classService;
    }

    @GetMapping
    public List<AcademicClass> getAllClasses() { return classService.getAllClasses(); }

    @GetMapping("/{id}")
    public AcademicClass getClassById(@PathVariable Long id) {
        return classService.getClassById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AcademicClass addClass(@RequestBody AcademicClass academicClass) {
        return classService.addClass(academicClass);
    }

    @PostMapping("/bulk")
    @ResponseStatus(HttpStatus.CREATED)
    public List<AcademicClass> importClasses(@RequestBody List<String> classNames) {
        return classService.importClasses(classNames);
    }

    @PutMapping("/{id}")
    public AcademicClass updateClass(@PathVariable Long id, @RequestBody AcademicClass academicClass) {
        return classService.updateClass(id, academicClass);
    }

    @DeleteMapping("/all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAllClasses() { classService.deleteAllClasses(); }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteClass(@PathVariable Long id) { classService.deleteClass(id); }
}
