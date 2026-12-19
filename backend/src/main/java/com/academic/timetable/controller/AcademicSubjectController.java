package com.academic.timetable.controller;

import com.academic.timetable.entity.AcademicSubject;
import com.academic.timetable.service.AcademicSubjectService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/subjects")
@CrossOrigin(origins = "http://localhost:5173")
public class AcademicSubjectController {
    private final AcademicSubjectService subjectService;

    public AcademicSubjectController(AcademicSubjectService subjectService) {
        this.subjectService = subjectService;
    }

    @GetMapping
    public List<AcademicSubject> getAllSubjects() { return subjectService.getAllSubjects(); }

    @GetMapping("/{id}")
    public AcademicSubject getSubjectById(@PathVariable Long id) {
        return subjectService.getSubjectById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AcademicSubject addSubject(@RequestBody AcademicSubject subject) {
        return subjectService.addSubject(subject);
    }

    @PutMapping("/{id}")
    public AcademicSubject updateSubject(@PathVariable Long id, @RequestBody AcademicSubject subject) {
        return subjectService.updateSubject(id, subject);
    }

    @DeleteMapping("/all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAllSubjects() { subjectService.deleteAllSubjects(); }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSubject(@PathVariable Long id) { subjectService.deleteSubject(id); }
}
