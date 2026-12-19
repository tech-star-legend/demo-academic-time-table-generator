import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  Bell, BookOpen, CalendarDays, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, Clock3, DoorOpen, Download, GraduationCap, LayoutDashboard,
  Search, Settings2, ShieldCheck, Sparkles, Users,
  WandSparkles, LockKeyhole, MoreHorizontal, Pencil, RotateCcw, X,
  Check, AlertCircle, Upload
} from "lucide-react";

type NavItem = { label: string; icon: typeof LayoutDashboard };
type Assignment = { subject: string; faculty: string; room: string; tone: string; locked?: boolean };
type Slot = { day: string; index: number; item: Assignment };
type OtherClassSlot = { className: string; day: string; index: number; item: Assignment };
type SubjectRecord = { id: number; className: string; name: string; faculty: string[]; weeklyHours: number };
type FacultyRecord = { id: number; staffId: string; name: string; designation: FacultyDesignation };
type ClassRecord = { id: number; className: string };
type RepairPreview = OtherClassSlot & { fromDay: string; fromIndex: number };
type ChangePreview = Slot & { repairs: RepairPreview[] };

const primaryNav: NavItem[] = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Timetable", icon: CalendarDays },
  { label: "Classes", icon: GraduationCap },
  { label: "Faculty", icon: Users },
  { label: "Subjects", icon: BookOpen },
  { label: "Classrooms", icon: DoorOpen },
];

const periods = [
  { time: "01:30 PM – 02:25 PM", label: "Hour 1" },
  { time: "02:25 PM – 03:20 PM", label: "Hour 2" },
  { time: "03:20 PM – 04:15 PM", label: "Hour 3" },
  { time: "04:30 PM – 05:20 PM", label: "Hour 4" },
  { time: "05:20 PM – 06:10 PM", label: "Hour 5" },
];
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const subjects = ["Java Programming", "Database Systems", "Computer Networks", "Mathematics", "Operating Systems"];
const initialRooms = ["Lab 02", "Room 204", "Room 205", "Lab 01"];
const facultyDesignations = ["HOD", "Associate Professor", "Assistant Professor"] as const;
type FacultyDesignation = typeof facultyDesignations[number];
const otherClassName = "Information Technology · Semester V · Section A";
const initialOtherClassSlots: OtherClassSlot[] = [
  { className: otherClassName, day: "Monday", index: 0, item: { subject: "Web Technology", faculty: "R. Priya", room: "Room 205", tone: "blue" } },
  { className: otherClassName, day: "Tuesday", index: 0, item: { subject: "Software Engineering", faculty: "M. Arun", room: "Room 205", tone: "amber" } },
];

const initialSchedule: Record<string, Assignment[]> = {
  Monday: [
    { subject: "Java Programming", faculty: "S. Karthik", room: "Lab 02", tone: "violet" },
    { subject: "Database Systems", faculty: "A. Nisha", room: "Room 204", tone: "blue" },
    { subject: "Computer Networks", faculty: "M. Arun", room: "Room 204", tone: "amber" },
    { subject: "Java Programming", faculty: "S. Karthik", room: "Lab 02", tone: "violet" },
    { subject: "Mathematics", faculty: "P. Meena", room: "Room 204", tone: "green" },
  ],
  Tuesday: [
    { subject: "Operating Systems", faculty: "K. Divya", room: "Room 204", tone: "green" },
    { subject: "Java Programming", faculty: "S. Karthik", room: "Lab 02", tone: "violet" },
    { subject: "Database Systems", faculty: "R. Priya", room: "Room 204", tone: "blue" },
    { subject: "Mathematics", faculty: "P. Meena", room: "Room 204", tone: "green" },
    { subject: "Computer Networks", faculty: "M. Arun", room: "Room 204", tone: "amber" },
  ],
  Wednesday: [
    { subject: "Database Systems", faculty: "R. Priya", room: "Room 204", tone: "blue" },
    { subject: "Mathematics", faculty: "P. Meena", room: "Room 204", tone: "green" },
    { subject: "Java Programming", faculty: "S. Karthik", room: "Lab 02", tone: "violet" },
    { subject: "Operating Systems", faculty: "K. Divya", room: "Room 204", tone: "green" },
    { subject: "Computer Networks", faculty: "M. Arun", room: "Room 204", tone: "amber" },
  ],
  Thursday: [
    { subject: "Computer Networks", faculty: "M. Arun", room: "Room 204", tone: "amber" },
    { subject: "Operating Systems", faculty: "K. Divya", room: "Room 204", tone: "green" },
    { subject: "Database Systems", faculty: "R. Priya", room: "Room 204", tone: "blue" },
    { subject: "Java Programming", faculty: "S. Karthik", room: "Lab 02", tone: "violet" },
    { subject: "Mathematics", faculty: "P. Meena", room: "Room 204", tone: "green" },
  ],
  Friday: [
    { subject: "Mathematics", faculty: "P. Meena", room: "Room 204", tone: "green" },
    { subject: "Computer Networks", faculty: "M. Arun", room: "Room 204", tone: "amber" },
    { subject: "Operating Systems", faculty: "K. Divya", room: "Room 204", tone: "green" },
    { subject: "Database Systems", faculty: "R. Priya", room: "Room 204", tone: "blue" },
    { subject: "Java Programming", faculty: "S. Karthik", room: "Lab 02", tone: "violet" },
  ],
};
const toneFor = (subject: string) => {
  if (subject === "Java Programming") return "violet";
  if (subject === "Database Systems") return "blue";
  if (subject === "Computer Networks") return "amber";
  return "green";
};

function App() {
  const [active, setActive] = useState("Overview");
  const [classRecords, setClassRecords] = useState<ClassRecord[]>([]);
  const classes = classRecords.map(record => record.className);
  const [classLoading, setClassLoading] = useState(true);
  const [classSaving, setClassSaving] = useState(false);
  const [classError, setClassError] = useState("");
  const [facultyRecords, setFacultyRecords] = useState<FacultyRecord[]>([]);
  const facultyMembers = facultyRecords.map(record => record.name);
  const [designations, setDesignations] = useState<Record<string, FacultyDesignation>>({});
  const [facultyLoading, setFacultyLoading] = useState(true);
  const [facultySaving, setFacultySaving] = useState(false);
  const [facultyError, setFacultyError] = useState("");
  const [adminFaculty, setAdminFaculty] = useState("");
  const [adminDesignationDraft, setAdminDesignationDraft] = useState<FacultyDesignation>("Associate Professor");
  const [facultyModalOpen, setFacultyModalOpen] = useState(false);
  const [facultyNameDraft, setFacultyNameDraft] = useState("");
  const [facultyStaffIdDraft, setFacultyStaffIdDraft] = useState("");
  const [facultyDesignationDraft, setFacultyDesignationDraft] = useState<FacultyDesignation>("Assistant Professor");
  const [editingFacultyName, setEditingFacultyName] = useState<string | null>(null);
  const [editingFacultyRecordId, setEditingFacultyRecordId] = useState<number | null>(null);
  const [rooms, setRooms] = useState<string[]>(initialRooms);
  const [availability, setAvailability] = useState<Record<string, Record<string, boolean>>>({});
  const [workingDays, setWorkingDays] = useState<string[]>(days);
  const [periodCount, setPeriodCount] = useState(5);
  const [academicYear, setAcademicYear] = useState("2026–2027");
  const [subjectRecords, setSubjectRecords] = useState<SubjectRecord[]>([]);
  const [subjectLoading, setSubjectLoading] = useState(true);
  const [subjectSaving, setSubjectSaving] = useState(false);
  const [subjectError, setSubjectError] = useState("");
  const [subjectClass, setSubjectClass] = useState("Computer Science · Semester V · Section A");
  const [subjectName, setSubjectName] = useState("");
  const [subjectStaff, setSubjectStaff] = useState<string[]>([""]);
  const [subjectHours, setSubjectHours] = useState("5");
  const [editingSubjectId, setEditingSubjectId] = useState<number | null>(null);
  const [selectedClass, setSelectedClass] = useState("Computer Science · Semester V · Section A");
  const [classSchedules, setClassSchedules] = useState<Record<string, Record<string, Assignment[]>>>(() => Object.fromEntries(["Computer Science · Semester V · Section A", "Information Technology · Semester V · Section A", "Computer Science · Semester III · Section A", "Computer Science · Semester III · Section B", "Information Technology · Semester III · Section A", "Computer Applications · Semester V · Section A", "Computer Science · Semester I · Section A", "Information Technology · Semester I · Section A"].map((name, classIndex) => [name, Object.fromEntries(Object.entries(initialSchedule).map(([day, slots]) => [day, slots.map((slot, index) => classIndex === 0 ? { ...slot } : { ...slot, subject: subjects[(subjects.indexOf(slot.subject) + classIndex) % subjects.length], tone: toneFor(subjects[(subjects.indexOf(slot.subject) + classIndex) % subjects.length]) })]))])));
  const schedule = classSchedules[selectedClass] ?? initialSchedule;
  const setSchedule = (updater: (current: Record<string, Assignment[]>) => Record<string, Assignment[]>) => setClassSchedules(current => ({ ...current, [selectedClass]: updater(current[selectedClass] ?? initialSchedule) }));
  const [originalSchedule] = useState<Record<string, Assignment[]>>(() => JSON.parse(JSON.stringify(initialSchedule)));
  const [selectedDay, setSelectedDay] = useState("Monday");
  const [importSummary, setImportSummary] = useState("");
  const [showAllDays, setShowAllDays] = useState(true);
  const [notice, setNotice] = useState("");
  const [facultyFilter, setFacultyFilter] = useState("All faculty");
  const [roomFilter, setRoomFilter] = useState("All rooms");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Slot | null>(null);
  const [draft, setDraft] = useState<Assignment | null>(null);
  const [preview, setPreview] = useState<ChangePreview | null>(null);
  const [otherClassSlots, setOtherClassSlots] = useState<OtherClassSlot[]>(initialOtherClassSlots);

  const loadFaculty = async () => {
    setFacultyLoading(true);
    setFacultyError("");
    try {
      const response = await fetch("http://localhost:8080/api/faculties");
      if (!response.ok) throw new Error("Unable to load faculty records (HTTP " + response.status + ").");
      const records = await response.json() as FacultyRecord[];
      setFacultyRecords(records);
      setDesignations(Object.fromEntries(records.map(record => [record.name, record.designation as FacultyDesignation])));
      setAdminFaculty(current => records.some(record => record.name === current) ? current : (records[0]?.name ?? ""));
    } catch (error) {
      setFacultyError(error instanceof Error ? error.message : "Could not connect to the faculty service. Check that the backend is running.");
    } finally {
      setFacultyLoading(false);
    }
  };

  const loadSubjects = async () => {
    setSubjectLoading(true);
    setSubjectError("");
    try {
      const response = await fetch("http://localhost:8080/api/subjects");
      if (!response.ok) throw new Error("Unable to load subject records (HTTP " + response.status + ").");
      const records = await response.json() as SubjectRecord[];
      setSubjectRecords(records);
    } catch (error) {
      setSubjectError(error instanceof Error ? error.message : "Could not connect to the subject service. Check that the backend is running.");
    } finally {
      setSubjectLoading(false);
    }
  };

  const loadClasses = async () => {
    setClassLoading(true);
    setClassError("");
    try {
      const response = await fetch("http://localhost:8080/api/classes");
      if (!response.ok) throw new Error("Unable to load class records (HTTP " + response.status + ").");
      const records = await response.json() as ClassRecord[];
      setClassRecords(records);
      const names = records.map(record => record.className);
      setSelectedClass(current => names.includes(current) ? current : (names[0] ?? ""));
      setSubjectClass(current => names.includes(current) ? current : (names[0] ?? ""));
    } catch (error) {
      setClassError(error instanceof Error ? error.message : "Could not connect to the class service. Check that the backend is running.");
    } finally {
      setClassLoading(false);
    }
  };

  useEffect(() => { void loadFaculty(); void loadClasses(); void loadSubjects(); }, []);

  const addClass = async (className: string) => {
    const name = className.trim();
    if (!name) return;
    setClassSaving(true); setClassError("");
    try {
      const response = await fetch("http://localhost:8080/api/classes", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ className: name })
      });
      if (!response.ok) {
        let message = "Class could not be saved (HTTP " + response.status + ").";
        try { const body = await response.json(); if (body.error) message = body.error; } catch { /* use status message */ }
        throw new Error(message);
      }
      await loadClasses();
      setNotice("Class added and saved to the academic database.");
    } catch (error) {
      setClassError(error instanceof Error ? error.message : "Class could not be saved.");
    } finally { setClassSaving(false); }
  };

  const renameClass = async (oldName: string, newName: string) => {
    const name = newName.trim();
    const record = classRecords.find(item => item.className === oldName);
    if (!record || !name || name === oldName) return;
    setClassSaving(true); setClassError("");
    try {
      const response = await fetch("http://localhost:8080/api/classes/" + record.id, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ className: name })
      });
      if (!response.ok) {
        let message = "Class could not be updated (HTTP " + response.status + ").";
        try { const body = await response.json(); if (body.error) message = body.error; } catch { /* use status message */ }
        throw new Error(message);
      }
      await loadSubjects();
      setClassSchedules(current => {
        const next = { ...current };
        if (next[oldName]) { next[name] = next[oldName]; delete next[oldName]; }
        return next;
      });
      setSelectedClass(current => current === oldName ? name : current);
      setSubjectClass(current => current === oldName ? name : current);
      await loadClasses();
      setNotice("Class details updated and saved to the academic database.");
    } catch (error) {
      setClassError(error instanceof Error ? error.message : "Class could not be updated.");
    } finally { setClassSaving(false); }
  };

  const deleteClass = async (className: string) => {
    const record = classRecords.find(item => item.className === className);
    if (!record || !window.confirm("Delete this class record? Registered subjects for this class will also be removed from this session.")) return;
    setClassSaving(true); setClassError("");
    try {
      const response = await fetch("http://localhost:8080/api/classes/" + record.id, { method: "DELETE" });
      if (!response.ok) throw new Error("Class could not be deleted (HTTP " + response.status + ").");
      await loadSubjects();
      setClassSchedules(current => { const next = { ...current }; delete next[className]; return next; });
      await loadClasses();
      setNotice("Class deleted from the academic database.");
    } catch (error) {
      setClassError(error instanceof Error ? error.message : "Class could not be deleted.");
    } finally { setClassSaving(false); }
  };

  const deleteAllClasses = async () => {
    if (!window.confirm("Delete ALL classes? This will also remove all registered subjects from this session. This action cannot be undone.")) return;
    setClassSaving(true); setClassError("");
    try {
      const response = await fetch("http://localhost:8080/api/classes/all", { method: "DELETE" });
      if (!response.ok) throw new Error("Class records could not be deleted (HTTP " + response.status + ").");
      await loadSubjects(); setClassSchedules({}); setSelectedClass(""); setSubjectClass(""); setEditingSubjectId(null);
      await loadClasses();
      setNotice("All class records were deleted from the academic database.");
    } catch (error) {
      setClassError(error instanceof Error ? error.message : "Class records could not be deleted.");
    } finally { setClassSaving(false); }
  };

  const importClasses = async (names: string[]) => {
    if (!names.length) { setImportSummary("No class names were found in the first column."); return; }
    setClassSaving(true); setClassError("");
    try {
      const response = await fetch("http://localhost:8080/api/classes/bulk", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(names)
      });
      if (!response.ok) {
        let message = "Class import failed (HTTP " + response.status + ").";
        try { const body = await response.json(); if (body.error) message = body.error; } catch { /* use status message */ }
        throw new Error(message);
      }
      const imported = await response.json() as ClassRecord[];
      await loadClasses();
      setImportSummary("Processed " + names.length + " class name(s); " + imported.length + " new record(s) saved. Existing class names were skipped.");
    } catch (error) {
      setClassError(error instanceof Error ? error.message : "Class import failed.");
    } finally { setClassSaving(false); }
  };

  const saveFacultyRecord = async () => {
    const name = facultyNameDraft.trim();
    const staffId = facultyStaffIdDraft.trim();
    if (!name || !staffId) {
      setFacultyError("Staff ID and faculty name are required.");
      return;
    }
    setFacultySaving(true);
    setFacultyError("");
    try {
      const editingRecord = editingFacultyRecordId === null ? null : facultyRecords.find(record => record.id === editingFacultyRecordId);
      const response = await fetch(editingRecord ? "http://localhost:8080/api/faculties/" + editingRecord.id : "http://localhost:8080/api/faculties", {
        method: editingRecord ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffId, name, designation: facultyDesignationDraft })
      });
      if (!response.ok) {
        let message = "Faculty could not be saved (HTTP " + response.status + ").";
        try { const body = await response.json(); if (body.error) message = body.error; } catch { /* use status message */ }
        throw new Error(message);
      }
      const oldName = editingRecord?.name;
      await loadFaculty();
      if (oldName && oldName !== name) {
        setClassSchedules(current => Object.fromEntries(Object.entries(current).map(([className, classSchedule]) => [className, Object.fromEntries(Object.entries(classSchedule).map(([day, slots]) => [day, slots.map(slot => slot.faculty === oldName ? { ...slot, faculty: name } : slot)]))])));
        setOtherClassSlots(current => current.map(slot => slot.item.faculty === oldName ? { ...slot, item: { ...slot.item, faculty: name } } : slot));
        if (adminFaculty === oldName) setAdminFaculty(name);
        if (facultyFilter === oldName) setFacultyFilter(name);
      }
      setFacultyModalOpen(false);
      setNotice(editingRecord ? "Faculty details updated successfully." : "Faculty member added successfully.");
    } catch (error) {
      setFacultyError(error instanceof Error ? error.message : "Faculty could not be saved.");
    } finally {
      setFacultySaving(false);
    }
  };

  const deleteFacultyRecord = async (record: FacultyRecord) => {
    if (!window.confirm("Remove " + record.name + " (" + record.staffId + ")? Existing timetable assignments will remain unchanged.")) return;
    setFacultyError("");
    try {
      const response = await fetch("http://localhost:8080/api/faculties/" + record.id, { method: "DELETE" });
      if (!response.ok) throw new Error("Faculty could not be deleted (HTTP " + response.status + ").");
      await loadFaculty();
      setNotice("Faculty member deleted successfully.");
    } catch (error) {
      setFacultyError(error instanceof Error ? error.message : "Faculty could not be deleted.");
    }
  };

  const saveFacultyDesignation = async () => {
    const record = facultyRecords.find(item => item.name === adminFaculty);
    if (!record) return;
    setFacultySaving(true);
    setFacultyError("");
    try {
      const response = await fetch("http://localhost:8080/api/faculties/" + record.id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffId: record.staffId, name: record.name, designation: adminDesignationDraft })
      });
      if (!response.ok) {
        let message = "Designation could not be saved (HTTP " + response.status + ").";
        try { const body = await response.json(); if (body.error) message = body.error; } catch { /* use status message */ }
        throw new Error(message);
      }
      await loadFaculty();
      setNotice("Designation updated and saved to the academic database.");
    } catch (error) {
      setFacultyError(error instanceof Error ? error.message : "Designation could not be saved.");
    } finally {
      setFacultySaving(false);
    }
  };

  const deleteAllFacultyRecords = async () => {
    if (!window.confirm("Delete ALL faculty members? This will also clear registered subject staff assignments and availability records. This action cannot be undone.")) return;
    setFacultySaving(true);
    setFacultyError("");
    try {
      const subjectResponse = await fetch("http://localhost:8080/api/subjects/all", { method: "DELETE" });
      if (!subjectResponse.ok) throw new Error("Registered subjects could not be cleared (HTTP " + subjectResponse.status + ").");
      const responses = await Promise.all(facultyRecords.map(record => fetch("http://localhost:8080/api/faculties/" + record.id, { method: "DELETE" })));
      const failed = responses.find(response => !response.ok);
      if (failed) throw new Error("Some faculty records could not be deleted (HTTP " + failed.status + ").");
      await loadFaculty();
      setAvailability({});
      setSubjectRecords([]);
      setSubjectStaff([""]);
      setAdminFaculty("");
      setFacultyFilter("All faculty");
      setNotice("All faculty records and their subject staff assignments were deleted.");
    } catch (error) {
      setFacultyError(error instanceof Error ? error.message : "Faculty records could not be deleted.");
      await loadFaculty();
    } finally {
      setFacultySaving(false);
    }
  };

  const visibleDays = showAllDays ? days : [selectedDay];
  const rankedFaculty = [...facultyMembers].sort((a,b) => {
    const rank = (name: string) => facultyDesignations.indexOf(designations[name] ?? "Assistant Professor");
    return rank(a) - rank(b) || facultyMembers.indexOf(a) - facultyMembers.indexOf(b);
  });
  const getStaffAllocation = (record: SubjectRecord) => {
    const otherRecords = subjectRecords.filter(item => item.id !== record.id);
    const estimatedLoad = (staff: string) => otherRecords.reduce((total, item) =>
      item.faculty.includes(staff) ? total + item.weeklyHours / item.faculty.length : total, 0);
    const allocation = Object.fromEntries(record.faculty.map(staff => [staff, 0])) as Record<string, number>;
    for (let period = 0; period < record.weeklyHours; period++) {
      const nextStaff = [...record.faculty].sort((a, b) =>
        (estimatedLoad(a) + allocation[a]) - (estimatedLoad(b) + allocation[b])
      )[0];
      allocation[nextStaff] += 1;
    }
    return allocation;
  };
  const selectedClassHours = subjectRecords.filter(item => item.className === subjectClass && item.id !== editingSubjectId).reduce((total, item) => total + item.weeklyHours, 0);
  const resetSubjectForm = () => {
    setSubjectName("");
    setSubjectStaff(facultyMembers[0] ? [facultyMembers[0]] : [""]);
    setSubjectHours("5");
    setEditingSubjectId(null);
  };
  const saveSubject = async () => {
    const name = subjectName.trim();
    const hours = Number(subjectHours);
    const assignedFaculty = subjectStaff;
    if (!subjectClass || !name || !assignedFaculty.length || assignedFaculty.some(staff => !facultyMembers.includes(staff)) || !Number.isInteger(hours) || hours < 1 || hours > 30 || assignedFaculty.length > hours) {
      setNotice("Complete every staff selection. Select at least one staff member, and ensure the number of staff does not exceed the weekly hours.");
      return;
    }
    if (selectedClassHours + hours > 30) {
      setNotice("This class has only " + (30 - selectedClassHours) + " weekly period(s) remaining. A class cannot exceed 30 periods in total.");
      return;
    }
    if (new Set(assignedFaculty).size !== assignedFaculty.length) {
      setNotice("Select each staff member only once.");
      return;
    }
    const duplicate = subjectRecords.some(item => item.id !== editingSubjectId && item.className === subjectClass && item.name.toLowerCase() === name.toLowerCase());
    if (duplicate) {
      setNotice("This subject is already registered for the selected class.");
      return;
    }
    setSubjectSaving(true);
    setSubjectError("");
    try {
      const editingRecord = editingSubjectId === null ? null : subjectRecords.find(item => item.id === editingSubjectId);
      const response = await fetch(editingRecord ? "http://localhost:8080/api/subjects/" + editingRecord.id : "http://localhost:8080/api/subjects", {
        method: editingRecord ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ className: subjectClass, name, faculty: assignedFaculty, weeklyHours: hours })
      });
      if (!response.ok) {
        let message = "Subject could not be saved (HTTP " + response.status + ").";
        try { const body = await response.json(); if (body.error) message = body.error; } catch { /* use status message */ }
        throw new Error(message);
      }
      await loadSubjects();
      setNotice(editingRecord ? "Subject details updated and saved to the academic database." : "Subject added and saved to the academic database.");
      resetSubjectForm();
    } catch (error) {
      setSubjectError(error instanceof Error ? error.message : "Subject could not be saved.");
    } finally {
      setSubjectSaving(false);
    }
  };

  const deleteSubjectRecord = async (record: SubjectRecord) => {
    if (!window.confirm("Delete " + record.name + " for " + record.className + "?")) return;
    setSubjectSaving(true);
    setSubjectError("");
    try {
      const response = await fetch("http://localhost:8080/api/subjects/" + record.id, { method: "DELETE" });
      if (!response.ok) throw new Error("Subject could not be deleted (HTTP " + response.status + ").");
      await loadSubjects();
      if (editingSubjectId === record.id) resetSubjectForm();
      setNotice("Subject deleted from the academic database.");
    } catch (error) {
      setSubjectError(error instanceof Error ? error.message : "Subject could not be deleted.");
    } finally {
      setSubjectSaving(false);
    }
  };

  const deleteAllSubjectRecords = async () => {
    if (!window.confirm("Delete ALL registered subjects and their staff assignments? This action cannot be undone.")) return;
    setSubjectSaving(true);
    setSubjectError("");
    try {
      const response = await fetch("http://localhost:8080/api/subjects/all", { method: "DELETE" });
      if (!response.ok) throw new Error("Subject records could not be deleted (HTTP " + response.status + ").");
      await loadSubjects();
      resetSubjectForm();
      setNotice("All subjects were deleted from the academic database.");
    } catch (error) {
      setSubjectError(error instanceof Error ? error.message : "Subject records could not be deleted.");
    } finally {
      setSubjectSaving(false);
    }
  };
  const filteredCount = useMemo(() => days.reduce((total, day) => total + schedule[day].filter(item =>
    (facultyFilter === "All faculty" || item.faculty === facultyFilter) &&
    (roomFilter === "All rooms" || item.room === roomFilter) &&
    (!search || (item.subject + " " + item.faculty + " " + item.room).toLowerCase().includes(search.toLowerCase()))
  ).length, 0), [schedule, facultyFilter, roomFilter, search]);

  const openEditor = (day: string, index: number) => {
    const item = schedule[day][index];
    setEditing({ day, index, item });
    setDraft({ ...item });
  };
  const handleGenerate = () => setNotice("Demo mode: timetable generation will be connected to the Java scheduling engine in a later phase.");
  const saveDraft = () => {
    if (!editing || !draft) return;
    const repairs: RepairPreview[] = [];
    const norm = (value: string) => value.trim().toLocaleLowerCase();
    const colliding = otherClassSlots.filter(slot =>
      norm(slot.day) === norm(editing.day) && Number(slot.index) === Number(editing.index) &&
      (norm(slot.item.faculty) === norm(draft.faculty) || norm(slot.item.room) === norm(draft.room))
    );
    for (const conflict of colliding) {
      if (conflict.item.locked) {
        setNotice("No valid repair: a conflicting assignment in " + conflict.className + " is locked. Unlock it or choose another assignment.");
        return;
      }
      let destination: { day: string; index: number } | null = null;
      for (const day of days) {
        for (let index = 0; index < periods.length; index++) {
          if (day === editing.day && index === editing.index) continue;
          const occupiedByOther = otherClassSlots.some(slot =>
            !(slot.className === conflict.className && slot.day === conflict.day && slot.index === conflict.index) &&
            slot.day === day && slot.index === index
          );
          const primary = schedule[day][index];
          const overlapsPrimary = primary.faculty === conflict.item.faculty || primary.room === conflict.item.room;
          if (!occupiedByOther && !overlapsPrimary) {
            destination = { day, index };
            break;
          }
        }
        if (destination) break;
      }
      if (!destination) {
        setNotice("No valid repair found. The proposed change would create a hard-constraint conflict. The timetable was not changed.");
        return;
      }
      repairs.push({ ...conflict, fromDay: conflict.day, fromIndex: conflict.index, day: destination.day, index: destination.index });
    }
    setPreview({ day: editing.day, index: editing.index, item: draft, repairs });
    setEditing(null);
  };
  const confirmChange = () => {
    if (!preview) return;
    setSchedule(current => ({
      ...current,
      [preview.day]: current[preview.day].map((item, index) => index === preview.index ? { ...preview.item, tone: toneFor(preview.item.subject) } : item)
    }));
    if (preview.repairs.length) {
      setOtherClassSlots(current => current.map(slot => {
        const repair = preview.repairs.find(item => item.className === slot.className && item.fromDay === slot.day && item.fromIndex === slot.index);
        return repair ? { ...slot, day: repair.day, index: repair.index } : slot;
      }));
      setNotice("Change applied with " + preview.repairs.length + " automatic rescheduling repair(s). Review the affected class activity.");
    } else {
      setNotice("Assignment updated. No cross-class faculty or room conflict was detected.");
    }
    setPreview(null);
  };
  const toggleLock = (day: string, index: number) => {
    setSchedule(current => ({
      ...current,
      [day]: current[day].map((item, i) => i === index ? { ...item, locked: !item.locked } : item)
    }));
  };
  const revertSlot = (day: string, index: number) => {
    setSchedule(current => ({
      ...current,
      [day]: current[day].map((item, i) => i === index ? { ...originalSchedule[day][index] } : item)
    }));
    setNotice("This slot was restored to its original sample assignment.");
  };
  const matches = (item: Assignment) =>
    (facultyFilter === "All faculty" || item.faculty === facultyFilter) &&
    (roomFilter === "All rooms" || item.room === roomFilter) &&
    (!search || (item.subject + " " + item.faculty + " " + item.room).toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><CalendarDays size={20} /></div><div><div className="brand-name">schedulr<span>.</span></div><div className="brand-caption">ACADEMIC PLANNER</div></div></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-stack" aria-label="Main navigation">
          {primaryNav.map(({ label, icon: Icon }) => <button key={label} className={"nav-link " + (active === label ? "active" : "")} onClick={() => setActive(label)}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>{label === "Timetable" && <span className="nav-count">01</span>}</button>)}
        </nav>
        <div className="workspace-label manage-label">CONFIGURATION</div>
        <nav className="nav-stack">
          <button className={"nav-link " + (active === "Availability" ? "active" : "")} onClick={() => setActive("Availability")}><Clock3 size={18} /><span>Availability</span></button>
          <button className={"nav-link " + (active === "Settings" ? "active" : "")} onClick={() => setActive("Settings")}><Settings2 size={18} /><span>Academic settings</span></button>
          <button className={"nav-link " + (active === "Administration" ? "active" : "")} onClick={() => setActive("Administration")}><ShieldCheck size={18} /><span>Administration</span></button>
        </nav>
        <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><div><strong>Need a hand?</strong><span>View planner guide</span></div><ChevronRight size={15} /></div><div className="profile-row"><div className="avatar">AD</div><div className="profile-copy"><strong>Administrator</strong><span>Department workspace</span></div><MoreHorizontal size={18} className="muted-icon" /></div></div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div className="breadcrumb">Workspace <ChevronRight size={14} /> <strong>{active}</strong></div><div className="top-actions"><div className="academic-pill"><span className="status-dot" /> Academic year 2026–27 <ChevronDown size={14} /></div><button className="icon-button" aria-label="Notifications"><Bell size={18} /><i /></button><div className="top-avatar">AD</div></div></header>
        <div className="page-content">
          <section className="welcome-row">
            <div><div className="eyebrow"><Sparkles size={14} /> YOUR DEPARTMENT AT A GLANCE</div><h1>{active === "Timetable" ? "Timetable workspace" : active === "Subjects" ? "Manage class subjects" : "Good afternoon, Admin"}<span>.</span></h1><p>{active === "Timetable" ? "Review assignments, filter the schedule and edit individual slots." : active === "Subjects" ? "Set weekly subject hours and distribute teaching periods across assigned staff." : "Here’s what’s happening with your academic schedule today."}</p></div>
            <div className="welcome-actions"><button className="btn-soft" onClick={() => setNotice("PDF and Excel export will be connected after backend integration.")}><Download size={16} /> Export</button><button className="btn-primary" onClick={handleGenerate}><WandSparkles size={16} /> Generate timetable</button></div>
          </section>
          {notice && <div className="notice-banner" role="status">{notice}<button onClick={() => setNotice("")}>Dismiss</button></div>}
          {active === "Overview" && <section className="stats-grid">
            <article className="stat-card"><div className="stat-top"><span>Total classes</span><div className="stat-icon purple"><GraduationCap size={18} /></div></div><div className="stat-value">08</div><div className="stat-foot"><span className="trend-up">+2</span> from previous semester</div></article>
            <article className="stat-card"><div className="stat-top"><span>Faculty members</span><div className="stat-icon blue"><Users size={18} /></div></div><div className="stat-value">16</div><div className="stat-foot">Across <strong>08</strong> subject areas</div></article>
            <article className="stat-card"><div className="stat-top"><span>Weekly periods</span><div className="stat-icon amber"><Clock3 size={18} /></div></div><div className="stat-value">150</div><div className="stat-foot">Across <strong>5</strong> working days</div></article>
            <article className="stat-card"><div className="stat-top"><span>Schedule health</span><div className="stat-icon green"><ShieldCheck size={18} /></div></div><div className="stat-value">98<span className="value-suffix">%</span></div><div className="stat-foot"><span className="health-dot" /> Demo data · Sample schedule</div></article>
          </section>}
          {active === "Classes" && <section className="panel management-panel"><div className="panel-heading"><div><div className="section-kicker">ACADEMIC STRUCTURE</div><h2>Class management</h2><p>Create classes or import a class list from Excel. Records are stored in the academic database.</p></div><div className="management-actions"><button className="btn-danger-soft" disabled={classes.length===0||classSaving} onClick={()=>void deleteAllClasses()}>Delete all</button><button className="btn-soft" onClick={()=>{const sheet=XLSX.utils.aoa_to_sheet([["Class Name"],[],[],[],[],[],[],[],[],[]]);const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,sheet,"Classes");XLSX.writeFile(book,"Class_Import_Template.xlsx");}}><Download size={14}/> Download template</button><label className="btn-soft import-button"><Upload size={14}/> Import Excel<input type="file" accept=".xlsx,.xls,.csv" disabled={classSaving} onChange={async event=>{const file=event.target.files?.[0];if(!file)return;try{const book=XLSX.read(await file.arrayBuffer());const sheet=book.Sheets[book.SheetNames[0]];const rows=XLSX.utils.sheet_to_json<unknown[]>(sheet,{header:1,defval:""}) as unknown[][];const values=Array.from(new Set(rows.map(row=>String(row[0]??"").trim()).filter(value=>value&&!["class name","class","classes"].includes(value.toLowerCase()))));await importClasses(values);setImportSummary(current=>current+" · Source: "+file.name);}catch{setImportSummary("Could not read workbook. Use the first column for class names.");}event.target.value="";}}/></label><button className="btn-primary" disabled={classSaving} onClick={() => { const value = window.prompt("Enter class, semester and section"); if (value?.trim()) void addClass(value.trim()); }}>+ Add class</button></div></div>{classError && <div className="notice-banner" role="alert">{classError}<button onClick={()=>setClassError("")}>Dismiss</button></div>}{importSummary && <div className="import-summary">{importSummary}</div>}{classLoading ? <div className="subject-empty"><strong>Loading class records…</strong><span>Connecting to the academic database.</span></div> : classes.length===0 ? <div className="subject-empty"><GraduationCap size={24}/><strong>No classes registered yet</strong><span>Add a class or import your class list to begin.</span></div> : <div className="management-list">{classes.map((item, index) => <div className="management-row" key={item}><div className="management-avatar"><GraduationCap size={17}/></div><div className="management-copy"><strong>{item}</strong><span>Database class record · {index + 1}</span></div><button className="btn-soft" disabled={classSaving} onClick={() => { const value = window.prompt("Edit class name", item); if (value?.trim()) void renameClass(item, value.trim()); }}>Edit</button><button className="text-action" disabled={classSaving} onClick={() => void deleteClass(item)}>Delete</button></div>)}</div>}</section>}
          {active === "Subjects" && <section className="panel management-panel subject-management">
            <div className="panel-heading"><div><div className="section-kicker">SUBJECT & TEACHING LOAD</div><h2>Subject management</h2><p>Register weekly subject requirements for each class and assign eligible staff members.</p></div><div className="management-actions"><span className="result-count">{subjectRecords.length} subjects</span><button className="btn-danger-soft" disabled={subjectRecords.length===0||subjectSaving} onClick={()=>void deleteAllSubjectRecords()}>Delete all</button></div></div>
            {subjectError && <div className="notice-banner" role="alert">{subjectError}<button onClick={()=>setSubjectError("")}>Dismiss</button></div>}
            <div className="subject-form">
              <div className="subject-form-title">{editingSubjectId === null ? "Add a subject" : "Edit subject details"}</div>
              <div className="subject-form-grid">
                <label className="field-label">Class<select value={subjectClass} onChange={event => setSubjectClass(event.target.value)}>{classes.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
                <label className="field-label">Subject name<input value={subjectName} onChange={event => setSubjectName(event.target.value)} placeholder="e.g. Mathematics" /></label>
                <label className="field-label">Weekly hours<input type="number" min="1" max="30" value={subjectHours} onChange={event => setSubjectHours(event.target.value)} /><small>Out of 30 periods per class per week</small></label>
                <div className="field-label staff-picker-field"><span>Staff members</span><div className="subject-staff-rows">{subjectStaff.map((staff,index)=><div className="subject-staff-row" key={index}><select value={staff} onChange={event=>setSubjectStaff(current=>current.map((value,row)=>row===index?event.target.value:value))}><option value="">Select staff member</option>{facultyMembers.filter(person=>person===staff||!subjectStaff.includes(person)).map(person=><option key={person} value={person}>{person}</option>)}</select>{subjectStaff.length>1&&<button type="button" className="text-action" onClick={()=>setSubjectStaff(current=>current.filter((_,row)=>row!==index))}>Remove</button>}</div>)}</div><button type="button" className="btn-soft add-staff-button" disabled={subjectStaff.length>=Number(subjectHours)||subjectStaff.length>=facultyMembers.length} onClick={()=>setSubjectStaff(current=>[...current,""])}>+ Add staff member</button><small>Add one staff member at a time. Maximum staff members: {Number(subjectHours)||0} (weekly hours).</small></div>
              </div>
              <div className="subject-form-footer"><span>Class weekly load: {selectedClassHours} / 30 periods already assigned · {30 - selectedClassHours} remaining. Staff share the subject hours; they are not duplicated.</span><div><button className="btn-soft" onClick={resetSubjectForm}>Clear</button><button className="btn-primary" disabled={subjectSaving||subjectLoading||classLoading||facultyLoading} onClick={()=>void saveSubject()}>{subjectSaving ? "Saving…" : editingSubjectId === null ? "+ Save subject" : "Update subject"}</button></div></div>
            </div>
            <div className="subject-list-heading"><div><h3>Registered subjects</h3><span>Staff allocations are calculated against their estimated workload in other classes.</span></div></div>
            {subjectLoading ? <div className="subject-empty"><strong>Loading subject records…</strong><span>Connecting to the academic database.</span></div> : subjectRecords.length === 0 ? <div className="subject-empty"><BookOpen size={24}/><strong>No subjects added yet</strong><span>Add the first subject using the form above.</span></div> : <div className="subject-record-list">{subjectRecords.map(record => { const allocation = getStaffAllocation(record); return <article className="subject-record" key={record.id}><div className="subject-record-main"><div className="management-avatar"><BookOpen size={17}/></div><div className="management-copy"><strong>{record.name}</strong><span>{record.className}</span></div><div className="subject-hours"><strong>{record.weeklyHours}/30</strong><span>periods / week</span></div></div><div className="allocation-area"><div className="allocation-label">STAFF PERIOD DISTRIBUTION</div>{record.faculty.map(staff => <div className="allocation-row" key={staff}><span>{staff}</span><div className="allocation-track"><i style={{width: (record.weeklyHours ? allocation[staff] / record.weeklyHours * 100 : 0) + "%"}} /></div><strong>{allocation[staff]} {allocation[staff] === 1 ? "period" : "periods"}</strong></div>)}<div className="allocation-total">Total allocated: <strong>{Object.values(allocation).reduce((sum, value) => sum + value, 0)} / {record.weeklyHours} periods</strong></div></div><div className="subject-record-actions"><button className="btn-soft" onClick={() => { setEditingSubjectId(record.id); setSubjectClass(record.className); setSubjectName(record.name); setSubjectStaff([...record.faculty]); setSubjectHours(String(record.weeklyHours)); window.scrollTo({top:0,behavior:"smooth"}); }}>Edit</button><button className="text-action" disabled={subjectSaving} onClick={() => void deleteSubjectRecord(record)}>Delete</button></div></article>; })}</div>}
            <div className="subject-rule-note"><AlertCircle size={15}/><span>Workload-aware distribution is an estimate based on other registered subject hours. The final timetable engine will validate actual period availability, prevent staff clashes across classes, and place each required period.</span></div>
          </section>}
          {active === "Faculty" && <section className="panel management-panel">
            <div className="panel-heading"><div><div className="section-kicker">STAFF DIRECTORY</div><h2>Faculty management</h2><p>Manage faculty records, Staff IDs and professional designations.</p></div><div className="management-actions"><button className="btn-danger-soft" disabled={facultyMembers.length===0||facultySaving} onClick={deleteAllFacultyRecords}>Delete all</button><button className="btn-primary" onClick={()=>{setEditingFacultyName(null);setEditingFacultyRecordId(null);setFacultyNameDraft("");setFacultyStaffIdDraft("");setFacultyDesignationDraft("Assistant Professor");setFacultyError("");setFacultyModalOpen(true);}}>+ Add faculty</button></div></div>
            {facultyError && <div className="notice-banner" role="alert">{facultyError}<button onClick={()=>setFacultyError("")}>Dismiss</button></div>}
            {facultyLoading ? <div className="subject-empty"><strong>Loading faculty records…</strong><span>Connecting to the academic database.</span></div> : facultyRecords.length===0 ? <div className="subject-empty"><Users size={24}/><strong>No faculty records found</strong><span>Add your first faculty member to begin the staff directory.</span></div> : <div className="management-list">{rankedFaculty.map((item,index)=>{const record=facultyRecords.find(person=>person.name===item);if(!record)return null;return <div className="management-row" key={record.id}><div className="management-avatar staff"><Users size={17}/></div><div className="management-copy"><strong>{item}</strong><span>{record.staffId} · {record.designation} · Rank {index+1}</span></div><button className="btn-soft" disabled={facultySaving} onClick={()=>{setEditingFacultyName(item);setEditingFacultyRecordId(record.id);setFacultyNameDraft(item);setFacultyStaffIdDraft(record.staffId);setFacultyDesignationDraft(record.designation as FacultyDesignation);setFacultyError("");setFacultyModalOpen(true);}}>Edit</button><button className="text-action" disabled={facultySaving} onClick={()=>void deleteFacultyRecord(record)}>Delete</button></div>;})}</div>}
            {facultyModalOpen && <div className="faculty-modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget&&!facultySaving)setFacultyModalOpen(false);}}><section className="faculty-modal" role="dialog" aria-modal="true" aria-labelledby="faculty-modal-title"><div className="faculty-modal-heading"><div><div className="section-kicker">{editingFacultyName?"UPDATE STAFF RECORD":"NEW STAFF RECORD"}</div><h2 id="faculty-modal-title">{editingFacultyName?"Edit faculty member":"Add faculty member"}</h2><p>Enter the Staff ID, faculty name and academic designation.</p></div><button className="modal-close" aria-label="Close" disabled={facultySaving} onClick={()=>setFacultyModalOpen(false)}><X size={18}/></button></div><label className="faculty-modal-field">Staff ID<input autoFocus value={facultyStaffIdDraft} onChange={event=>setFacultyStaffIdDraft(event.target.value)} placeholder="e.g. 123 or BHC-STE-00123" maxLength={13}/><small>Enter 1–5 digits. The BHC-STE prefix is added automatically.</small></label><label className="faculty-modal-field">Faculty name<input value={facultyNameDraft} onChange={event=>setFacultyNameDraft(event.target.value)} placeholder="e.g. S. Karthik" maxLength={100}/></label><label className="faculty-modal-field">Designation<select value={facultyDesignationDraft} onChange={event=>setFacultyDesignationDraft(event.target.value as FacultyDesignation)}><option value="HOD">HOD</option><option value="Associate Professor">Associate Professor</option><option value="Assistant Professor">Assistant Professor</option></select></label><div className="faculty-modal-note"><ShieldCheck size={15}/> HOD can be selected as a staff designation by an administrator.</div>{facultyError && <div className="import-summary" role="alert">{facultyError}</div>}<div className="faculty-modal-actions"><button className="btn-soft" disabled={facultySaving} onClick={()=>setFacultyModalOpen(false)}>Cancel</button><button className="btn-primary" disabled={facultySaving||!facultyNameDraft.trim()||!facultyStaffIdDraft.trim()} onClick={()=>void saveFacultyRecord()}>{facultySaving?"Saving…":editingFacultyName?"Save changes":"Add faculty member"}</button></div></section></div>}
          </section>}
          {active === "Administration" && <section className="panel management-panel admin-designation-panel">
            <div className="panel-heading"><div><div className="section-kicker">ADMIN CONTROL CENTRE</div><h2>Faculty designation & hierarchy</h2><p>Only administrators can update designations. Faculty members cannot edit their own designation from the staff directory.</p></div></div>
            <div className="admin-designation-editor"><label className="field-label">Select faculty member<select value={adminFaculty} onChange={event=>{setAdminFaculty(event.target.value);setAdminDesignationDraft(designations[event.target.value]??"Assistant Professor");}}>{rankedFaculty.map(name=><option key={name} value={name}>{name}</option>)}</select></label><label className="field-label">Designation<select value={adminDesignationDraft} onChange={event=>setAdminDesignationDraft(event.target.value as FacultyDesignation)}>{facultyDesignations.map(value=><option key={value}>{value}</option>)}</select></label><button className="btn-primary" disabled={!adminFaculty||facultySaving} onClick={()=>void saveFacultyDesignation()}>{facultySaving?"Saving…":"Save designation"}</button></div>
            <div className="hierarchy-note"><ShieldCheck size={16}/><span>Automatic seniority order: HOD → Associate Professor → Assistant Professor. Within each category, existing staff retain their order and newly added staff appear last.</span></div>
            <div className="management-list">{rankedFaculty.map((name,index)=><div className="management-row" key={name}><div className="management-avatar staff"><Users size={17}/></div><div className="management-copy"><strong>{index+1}. {name}</strong><span>{designations[name]??"Assistant Professor"}</span></div><span className="rank-tag">Rank {index+1}</span></div>)}</div>
          </section>}
          {active === "Classrooms" && <section className="panel management-panel">
            <div className="panel-heading"><div><div className="section-kicker">ROOM DIRECTORY</div><h2>Classroom management</h2><p>Maintain the rooms and laboratories available for timetable allocation.</p></div><button className="btn-primary" onClick={()=>{const value=window.prompt("Enter classroom or lab name");if(value?.trim()&&!rooms.includes(value.trim()))setRooms(current=>[...current,value.trim()]);}}>+ Add classroom</button></div>
            <div className="management-list">{rooms.map((room,index)=><div className="management-row" key={room}><div className="management-avatar"><DoorOpen size={17}/></div><div className="management-copy"><strong>{room}</strong><span>Available resource · {index+1}</span></div><button className="btn-soft" onClick={()=>{const value=window.prompt("Edit classroom name",room);if(value?.trim())setRooms(current=>current.map(item=>item===room?value.trim():item));}}>Edit</button><button className="text-action" onClick={()=>{if(window.confirm("Remove "+room+" from the room directory?"))setRooms(current=>current.filter(item=>item!==room));}}>Delete</button></div>)}</div>
          </section>}
          {active === "Availability" && <section className="panel management-panel">
            <div className="panel-heading"><div><div className="section-kicker">FACULTY AVAILABILITY</div><h2>Staff working days</h2><p>Mark the days each faculty member is available. Unavailable days should be excluded from future timetable generation.</p></div></div>
            <label className="field-label availability-person">Faculty member<select value={adminFaculty} onChange={event=>setAdminFaculty(event.target.value)}>{rankedFaculty.map(name=><option key={name}>{name}</option>)}</select></label>
            <div className="availability-grid">{days.map(day=><label className="availability-day" key={day}><input type="checkbox" checked={availability[adminFaculty]?.[day]??true} onChange={event=>setAvailability(current=>({...current,[adminFaculty]:{...Object.fromEntries(days.map(d=>[d,current[adminFaculty]?.[d]??true])),[day]:event.target.checked}}))}/><span>{day}</span><small>{(availability[adminFaculty]?.[day]??true)?"Available":"Unavailable"}</small></label>)}</div>
            <div className="hierarchy-note"><AlertCircle size={16}/><span>This prototype stores day-level availability in the current session. Period-specific availability and permanent database storage will be implemented with the backend.</span></div>
          </section>}
          {active === "Settings" && <section className="panel management-panel">
            <div className="panel-heading"><div><div className="section-kicker">ACADEMIC CONFIGURATION</div><h2>Academic settings</h2><p>Configure the academic year and the department's weekly timetable structure.</p></div></div>
            <div className="settings-form-grid"><label className="field-label">Academic year<input value={academicYear} onChange={event=>setAcademicYear(event.target.value)} /></label><label className="field-label">Teaching periods per day<input type="number" min="1" max="8" value={periodCount} onChange={event=>setPeriodCount(Math.max(1,Math.min(8,Number(event.target.value)||1)))} /></label></div>
            <div className="settings-days"><strong>Working days</strong><div>{days.map(day=><label key={day}><input type="checkbox" checked={workingDays.includes(day)} onChange={event=>setWorkingDays(current=>event.target.checked?[...current,day]:current.filter(value=>value!==day))}/>{day}</label>)}</div></div>
            <div className="hierarchy-note"><AlertCircle size={16}/><span>These settings are currently frontend session settings. The live timetable layout remains based on the configured sample periods until the scheduling engine is connected.</span></div>
            <button className="btn-primary" onClick={()=>setNotice("Academic settings updated for "+academicYear+".")}>Save academic settings</button>
          </section>}
          {(active === "Overview" || active === "Timetable") && <section className="content-grid">
            <article className="panel timetable-panel">
              <div className="panel-heading"><div><div className="section-kicker">SCHEDULE WORKSPACE</div><h2>Class timetable</h2><label className="class-picker"><span>Selected class</span><select value={selectedClass} onChange={event => setSelectedClass(event.target.value)}>{classes.map(item => <option key={item}>{item}</option>)}</select></label></div><span className="result-count">{filteredCount} matching slots</span></div>
              <div className="filter-toolbar">
                <label className="search-field"><Search size={15} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search subject, faculty or room" /></label>
                <select aria-label="Filter by faculty" value={facultyFilter} onChange={event => setFacultyFilter(event.target.value)}><option>All faculty</option>{facultyMembers.map(name => <option key={name}>{name}</option>)}</select>
                <select aria-label="Filter by classroom" value={roomFilter} onChange={event => setRoomFilter(event.target.value)}><option>All rooms</option>{rooms.map(room => <option key={room}>{room}</option>)}</select>
                <button className="clear-filters" onClick={() => { setSearch(""); setFacultyFilter("All faculty"); setRoomFilter("All rooms"); }}>Clear</button>
              </div>
              <div className="timetable-toolbar"><div className="view-tabs"><button className={showAllDays ? "selected" : ""} onClick={() => setShowAllDays(true)}>Weekly view</button><button className={!showAllDays ? "selected" : ""} onClick={() => setShowAllDays(false)}>Daily view</button></div><div className="week-control"><button aria-label="Previous day" onClick={() => setSelectedDay(days[Math.max(0, days.indexOf(selectedDay) - 1)])}><ChevronLeft size={16} /></button>{!showAllDays && <select aria-label="Select day" value={selectedDay} onChange={event => setSelectedDay(event.target.value)}>{days.map(day => <option key={day}>{day}</option>)}</select>}<span>18 – 22 Dec, 2026</span><button aria-label="Next day" onClick={() => setSelectedDay(days[Math.min(4, days.indexOf(selectedDay) + 1)])}><ChevronRight size={16} /></button></div></div>
              <div className="day-order-toolbar"><div><strong>Department day order</strong><span>One row per class · Select a day to view all classes together</span></div><select value={selectedDay} onChange={event => setSelectedDay(event.target.value)}>{days.map(day => <option key={day}>{day}</option>)}</select></div>
              <div className="timetable-scroll"><table className="day-order-table"><thead><tr><th className="class-column">CLASS / SECTION</th>{periods.slice(0,3).map(period => <th key={period.label}>{period.label}<span>{period.time}</span></th>)}{periods.slice(3).map(period => <th key={period.label}>{period.label}<span>{period.time}</span></th>)}</tr></thead><tbody>{classes.map(className => { const classDay=classSchedules[className]?.[selectedDay] ?? initialSchedule[selectedDay]; return <tr key={className}><th className="class-name-cell">{className}</th>{classDay.slice(0,3).map((item,index)=><td key={index}><button className={"day-order-slot "+item.tone} onClick={()=>{setSelectedClass(className);setActive("Timetable");setShowAllDays(false);}}><strong>{item.subject}</strong><span>{item.faculty}</span><small>{item.room}</small></button></td>)}{classDay.slice(3).map((item,index)=><td key={index+3}><button className={"day-order-slot "+item.tone} onClick={()=>{setSelectedClass(className);setActive("Timetable");setShowAllDays(false);}}><strong>{item.subject}</strong><span>{item.faculty}</span><small>{item.room}</small></button></td>)}</tr>;})}</tbody></table></div>
              <div className="panel-footer"><div className="legend"><span><i className="legend-dot violet-dot" /> Programming</span><span><i className="legend-dot blue-dot" /> Core subject</span><span><i className="legend-dot green-dot" /> Theory</span><span><i className="legend-dot amber-dot" /> Other</span></div><span className="editing-hint">Select any slot to edit · Locked slots are protected</span></div>
            </article>
            <aside className="right-column">
              <article className="panel generation-card"><div className="generation-art"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="sparkle-bubble"><WandSparkles size={22} /></div></div><div className="section-kicker">SMART SCHEDULING</div><h3>Build a better-balanced week.</h3><p>Generate a draft schedule while respecting faculty, classroom and class constraints.</p><button className="btn-primary full-width" onClick={handleGenerate}><Sparkles size={16} /> Start generation</button><div className="generation-note"><ShieldCheck size={14} /> Hard constraints come first</div></article>
              <article className="panel activity-card"><div className="activity-heading"><div><div className="section-kicker">QUICK GUIDE</div><h3>Slot management</h3></div><div className="activity-icon purple"><Pencil size={15} /></div></div><div className="guide-row"><Pencil size={14} /><span>Click a timetable slot to edit its subject, faculty or room.</span></div><div className="guide-row"><LockKeyhole size={14} /><span>Lock approved assignments to protect them from future changes.</span></div><div className="guide-row"><RotateCcw size={14} /><span>Restore an edited slot to its original sample value.</span></div><div className="guide-row"><ShieldCheck size={14} /><span>Cross-class conflict checking monitors a second sample class and proposes a safe open period for affected assignments.</span></div><div className="demo-disclaimer"><AlertCircle size={14} /> Prototype repair logic uses sample data; full department-wide solver comes later.</div></article>
            </aside>
          </section>}
          <footer className="page-footer"><span>Schedulr <span className="footer-dot">·</span> Academic Timetable Planning System</span><span>DEMO ENVIRONMENT <span className="footer-dot">·</span> Version 0.2.0</span></footer>
        </div>
      </main>

      {editing && draft && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setEditing(null); }}>
        <section className="editor-modal" role="dialog" aria-modal="true" aria-labelledby="editor-title">
          <div className="modal-heading"><div><div className="section-kicker">EDIT ASSIGNMENT</div><h2 id="editor-title">{editing.day} · {periods[editing.index].label}</h2><p>{periods[editing.index].time}</p></div><button className="modal-close" onClick={() => setEditing(null)} aria-label="Close"><X size={18} /></button></div>
          {editing.item.locked && <div className="locked-message"><LockKeyhole size={15} /> This assignment is locked. Unlock it before editing.</div>}
          <label className="field-label">Subject<select disabled={!!editing.item.locked} value={draft.subject} onChange={event => setDraft(current => current ? { ...current, subject: event.target.value, tone: toneFor(event.target.value) } : current)}>{subjects.map(subject => <option key={subject}>{subject}</option>)}</select></label>
          <label className="field-label">Faculty<select disabled={!!editing.item.locked} value={draft.faculty} onChange={event => setDraft(current => current ? { ...current, faculty: event.target.value } : current)}>{facultyMembers.map(person => <option key={person}>{person}</option>)}</select></label>
          <label className="field-label">Classroom<select disabled={!!editing.item.locked} value={draft.room} onChange={event => setDraft(current => current ? { ...current, room: event.target.value } : current)}>{rooms.map(room => <option key={room}>{room}</option>)}</select></label>
          <div className="modal-actions"><button className="btn-soft" onClick={() => { toggleLock(editing.day, editing.index); setEditing(null); }}>{editing.item.locked ? <><LockKeyhole size={15} /> Unlock slot</> : <><LockKeyhole size={15} /> Lock slot</>}</button><button className="btn-primary" disabled={!!editing.item.locked || (draft.subject === editing.item.subject && draft.faculty === editing.item.faculty && draft.room === editing.item.room)} onClick={saveDraft}><Check size={15} /> Review change</button></div>
          <button className="revert-action" onClick={() => { revertSlot(editing.day, editing.index); setEditing(null); }}><RotateCcw size={14} /> Revert to original assignment</button>
        </section>
      </div>}

      {preview && <div className="modal-backdrop"><section className="editor-modal preview-modal" role="dialog" aria-modal="true" aria-labelledby="preview-title">
        <div className="modal-heading"><div><div className="section-kicker">CHANGE REVIEW</div><h2 id="preview-title">Review assignment update</h2><p>{preview.day} · {periods[preview.index].label}</p></div><button className="modal-close" onClick={() => setPreview(null)} aria-label="Close"><X size={18} /></button></div>
        <div className="comparison-grid"><div><span className="comparison-label">CURRENT ASSIGNMENT</span><strong>{schedule[preview.day][preview.index].subject}</strong><span>{schedule[preview.day][preview.index].faculty}</span><small>{schedule[preview.day][preview.index].room}</small></div><div className="comparison-arrow"><ChevronRight size={18} /></div><div className="proposed-assignment"><span className="comparison-label">PROPOSED ASSIGNMENT</span><strong>{preview.item.subject}</strong><span>{preview.item.faculty}</span><small>{preview.item.room}</small></div></div>
        {preview.repairs.length > 0 ? <div className="repair-list"><div className="repair-list-title"><Check size={15} /> Automatic repair proposed ({preview.repairs.length})</div>{preview.repairs.map((repair, index) => <div className="repair-row" key={repair.className + repair.day + repair.index}><strong>{repair.className}</strong><span>{repair.item.subject} · {repair.item.faculty} · {repair.item.room}</span><small>Moved from {repair.fromDay} / {periods[repair.fromIndex].label} to {repair.day} / {periods[repair.index].label}</small></div>)}</div> : <div className="preview-note"><ShieldCheck size={16} /> No cross-class faculty or classroom conflict was found. Hard-constraint checks passed for this sample change.</div>}
        <div className="modal-actions"><button className="btn-soft" onClick={() => setPreview(null)}>Cancel</button><button className="btn-primary" onClick={confirmChange}><Check size={15} /> Confirm change</button></div>
      </section></div>}
    </div>
  );
}
export default App;
