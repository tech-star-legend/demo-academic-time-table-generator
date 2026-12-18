import { useState } from "react";
import {
  Bell, BookOpen, CalendarDays, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, Clock3, DoorOpen, Download, GraduationCap, LayoutDashboard,
  Plus, Search, Settings2, ShieldCheck, SlidersHorizontal, Sparkles,
  Users, WandSparkles, LockKeyhole, MoreHorizontal
} from "lucide-react";

type NavItem = { label: string; icon: typeof LayoutDashboard };

const primaryNav: NavItem[] = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Timetable", icon: CalendarDays },
  { label: "Classes", icon: GraduationCap },
  { label: "Faculty", icon: Users },
  { label: "Subjects", icon: BookOpen },
  { label: "Classrooms", icon: DoorOpen },
];

const periods = [
  { time: "09:00 – 09:50", label: "Period 01" },
  { time: "09:50 – 10:40", label: "Period 02" },
  { time: "11:00 – 11:50", label: "Period 03" },
  { time: "11:50 – 12:40", label: "Period 04" },
  { time: "01:30 – 02:20", label: "Period 05" },
];

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

const schedule: Record<string, { subject: string; faculty: string; room: string; tone: string }[]> = {
  Monday: [
    { subject: "Java Programming", faculty: "S. Karthik", room: "Lab 02", tone: "violet" },
    { subject: "Database Systems", faculty: "R. Priya", room: "Room 204", tone: "blue" },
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

function App() {
  const [active, setActive] = useState("Overview");
  const [selectedDay, setSelectedDay] = useState("Monday");
  const [showAllDays, setShowAllDays] = useState(true);
  const [notice, setNotice] = useState("");

  const handleGenerate = () => {
    setNotice("Demo mode: timetable generation will be connected to the scheduling engine in a later phase.");
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><CalendarDays size={20} /></div>
          <div><div className="brand-name">schedulr<span>.</span></div><div className="brand-caption">ACADEMIC PLANNER</div></div>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-stack" aria-label="Main navigation">
          {primaryNav.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-link ${active === label ? "active" : ""}`} onClick={() => setActive(label)}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              {label === "Timetable" && <span className="nav-count">01</span>}
            </button>
          ))}
        </nav>
        <div className="workspace-label manage-label">CONFIGURATION</div>
        <nav className="nav-stack">
          <button className={`nav-link ${active === "Availability" ? "active" : ""}`} onClick={() => setActive("Availability")}><Clock3 size={18} /><span>Availability</span></button>
          <button className={`nav-link ${active === "Settings" ? "active" : ""}`} onClick={() => setActive("Settings")}><Settings2 size={18} /><span>Academic settings</span></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><div><strong>Need a hand?</strong><span>View planner guide</span></div><ChevronRight size={15} /></div>
          <div className="profile-row"><div className="avatar">AD</div><div className="profile-copy"><strong>Administrator</strong><span>Department workspace</span></div><MoreHorizontal size={18} className="muted-icon" /></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">Workspace <ChevronRight size={14} /> <strong>{active}</strong></div>
          <div className="top-actions"><div className="academic-pill"><span className="status-dot" /> Academic year 2026–27 <ChevronDown size={14} /></div><button className="icon-button" aria-label="Notifications"><Bell size={18} /><i /></button><div className="top-avatar">AD</div></div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div><div className="eyebrow"><Sparkles size={14} /> YOUR DEPARTMENT AT A GLANCE</div><h1>Good afternoon, Admin<span>.</span></h1><p>Here’s what’s happening with your academic schedule today.</p></div>
            <div className="welcome-actions"><button className="btn-soft" onClick={() => setNotice("Export options will be enabled after timetable data integration.")}><Download size={16} /> Export</button><button className="btn-primary" onClick={handleGenerate}><WandSparkles size={16} /> Generate timetable</button></div>
          </section>

          {notice && <div className="notice-banner" role="status">{notice}<button onClick={() => setNotice("")}>Dismiss</button></div>}

          <section className="stats-grid">
            <article className="stat-card"><div className="stat-top"><span>Total classes</span><div className="stat-icon purple"><GraduationCap size={18} /></div></div><div className="stat-value">08</div><div className="stat-foot"><span className="trend-up">+2</span> from previous semester</div></article>
            <article className="stat-card"><div className="stat-top"><span>Faculty members</span><div className="stat-icon blue"><Users size={18} /></div></div><div className="stat-value">16</div><div className="stat-foot">Across <strong>08</strong> subject areas</div></article>
            <article className="stat-card"><div className="stat-top"><span>Weekly periods</span><div className="stat-icon amber"><Clock3 size={18} /></div></div><div className="stat-value">150</div><div className="stat-foot">Across <strong>5</strong> working days</div></article>
            <article className="stat-card"><div className="stat-top"><span>Schedule health</span><div className="stat-icon green"><ShieldCheck size={18} /></div></div><div className="stat-value">98<span className="value-suffix">%</span></div><div className="stat-foot"><span className="health-dot" /> Demo data · No critical conflicts</div></article>
          </section>

          <section className="content-grid">
            <article className="panel timetable-panel">
              <div className="panel-heading"><div><div className="section-kicker">SCHEDULE OVERVIEW</div><h2>Class timetable</h2><p>Computer Science · Semester V · Section A</p></div><button className="filter-button"><SlidersHorizontal size={15} /> Filters <ChevronDown size={14} /></button></div>
              <div className="timetable-toolbar"><div className="view-tabs"><button className="selected">Weekly view</button><button onClick={() => setShowAllDays(false)}>Daily view</button></div><div className="week-control"><button aria-label="Previous week"><ChevronLeft size={16} /></button><span>18 – 22 Dec, 2026</span><button aria-label="Next week"><ChevronRight size={16} /></button></div></div>
              <div className="timetable-scroll">
                <div className={`timetable-grid ${showAllDays ? "" : "daily-mode"}`}>
                  <div className="time-head">PERIOD</div>
                  {(showAllDays ? days : [selectedDay]).map(day => <div className="day-head" key={day}>{day}<span>{day === "Monday" ? "18" : day === "Tuesday" ? "19" : day === "Wednesday" ? "20" : day === "Thursday" ? "21" : "22"} DEC</span></div>)}
                  {periods.map((period, index) => <div className="grid-row" key={period.label}>
                    <div className="period-cell"><strong>{period.label}</strong><span>{period.time}</span></div>
                    {(showAllDays ? days : [selectedDay]).map(day => {
                      const item = schedule[day][index];
                      return <button key={day + period.label} className={`schedule-cell ${item.tone}`} onClick={() => setNotice(`Selected ${item.subject} · ${day}, ${period.label}. Slot editing and re-optimisation will be added in the timetable workspace.`)}>
                        <strong>{item.subject}</strong><span>{item.faculty}</span><small>{item.room}</small>
                      </button>;
                    })}
                  </div>)}
                </div>
              </div>
              <div className="panel-footer"><div className="legend"><span><i className="legend-dot violet-dot" /> Programming</span><span><i className="legend-dot blue-dot" /> Core subject</span><span><i className="legend-dot green-dot" /> Theory</span><span><i className="legend-dot amber-dot" /> Other</span></div><button className="text-action" onClick={() => setActive("Timetable")}>Open timetable <ChevronRight size={15} /></button></div>
            </article>

            <aside className="right-column">
              <article className="panel generation-card"><div className="generation-art"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="sparkle-bubble"><WandSparkles size={22} /></div></div><div className="section-kicker">SMART SCHEDULING</div><h3>Build a better-balanced week.</h3><p>Generate a draft schedule while respecting faculty, classroom and class constraints.</p><button className="btn-primary full-width" onClick={handleGenerate}><Sparkles size={16} /> Start generation</button><div className="generation-note"><ShieldCheck size={14} /> Hard constraints come first</div></article>
              <article className="panel activity-card"><div className="activity-heading"><div><div className="section-kicker">RECENT UPDATES</div><h3>Activity</h3></div><button className="icon-button small"><MoreHorizontal size={18} /></button></div><div className="activity-item"><div className="activity-icon purple"><CalendarDays size={16} /></div><div><strong>Timetable draft created</strong><span>Sample schedule · Today, 10:42 AM</span></div></div><div className="activity-item"><div className="activity-icon blue"><Users size={16} /></div><div><strong>Faculty records updated</strong><span>2 records · Yesterday</span></div></div><div className="activity-item"><div className="activity-icon amber"><LockKeyhole size={16} /></div><div><strong>Approved slots protected</strong><span>Demo status · 16 Dec, 3:20 PM</span></div></div><button className="activity-link" onClick={() => setNotice("Change history will be available when versioning is implemented.")}>View change history <ChevronRight size={14} /></button></article>
            </aside>
          </section>
          <footer className="page-footer"><span>Schedulr <span className="footer-dot">·</span> Academic Timetable Planning System</span><span>DEMO ENVIRONMENT <span className="footer-dot">·</span> Version 0.1.0</span></footer>
        </div>
      </main>
    </div>
  );
}

export default App;