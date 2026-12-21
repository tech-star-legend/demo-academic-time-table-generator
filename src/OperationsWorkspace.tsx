import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRightLeft, CalendarDays, CheckCircle2, ClipboardList, FlaskConical, Gauge, ShieldCheck, Users } from "lucide-react";

type FacultyRule = { rank: number; eligibleSubjects: string; substitutionHours: number; maxSubstitutionHours: number };
type LabSession = { id: string; label: string; dayOrder: number; period: number; className: string; subject: string; staff: string[]; normalMinimum: number; substitutionMinimum: number; capacity: number };
type AbsenceRecord = { id: string; date: string; dayOrder: number; faculty: string; periods: number[]; reason: string };
type Allocation = { id: string; labId?: string; absenceId: string; date: string; dayOrder: number; period: number; className: string; subject: string; absentFaculty: string; substitute: string; source: "LAB" | "AVAILABLE"; status: "DRAFT" | "PUBLISHED"; explanation: string };
type Store = { rules: Record<string, FacultyRule>; labs: LabSession[]; absences: AbsenceRecord[]; allocations: Allocation[]; busy: Record<string, string[]>; audit: string[] };

const periodLabels = ["H1 · 01:30–02:25", "H2 · 02:25–03:20", "H3 · 03:20–04:15", "H4 · 04:30–05:20", "H5 · 05:20–06:10"];
const subjects = ["Java Programming", "Python Programming", "Database Systems", "Computer Networks", "Mathematics", "Operating Systems"];
const classes = ["Computer Science · Semester V · Section A", "Information Technology · Semester V · Section A", "Computer Science · Semester III · Section A"];
const dateToday = new Date().toISOString().slice(0, 10);
const defaultStore = (faculty: string[]): Store => ({
  rules: Object.fromEntries(faculty.map((name, index) => [name, { rank: index + 1, eligibleSubjects: "Java Programming,Python Programming,Database Systems,Computer Networks,Mathematics,Operating Systems", substitutionHours: 0, maxSubstitutionHours: 8 }])),
  labs: [
    { id: "LAB-001", label: "Computer Programming Lab", dayOrder: 3, period: 1, className: classes[0], subject: "Python Programming", staff: faculty.slice(0, 2), normalMinimum: 2, substitutionMinimum: 1, capacity: 60 },
    { id: "LAB-002", label: "Database Lab", dayOrder: 3, period: 2, className: classes[1], subject: "Database Systems", staff: faculty.slice(2, 4), normalMinimum: 2, substitutionMinimum: 1, capacity: 60 }
  ],
  absences: [], allocations: [], busy: {}, audit: ["Workspace initialized. Sample lab allocations are clearly marked for configuration."]
});

function readStore(faculty: string[]): Store {
  try {
    const raw = localStorage.getItem("comsr.operations.v1");
    if (raw) {
      const parsed = JSON.parse(raw) as Store;
      const rules = { ...defaultStore(faculty).rules, ...parsed.rules };
      faculty.forEach((name, index) => { if (!rules[name]) rules[name] = { rank: index + 1, eligibleSubjects: subjects.join(","), substitutionHours: 0, maxSubstitutionHours: 8 }; });
      return { ...defaultStore(faculty), ...parsed, rules };
    }
  } catch { /* Recover with a clean workspace if stored data is unreadable. */ }
  return defaultStore(faculty);
}

export default function OperationsWorkspace({ active, facultyMembers, onNotice }: { active: string; facultyMembers: string[]; onNotice: (message: string) => void }) {
  const [store, setStore] = useState<Store>(() => readStore(facultyMembers));
  const [date, setDate] = useState(dateToday);
  const [dayOrder, setDayOrder] = useState(3);
  const [absentFaculty, setAbsentFaculty] = useState(facultyMembers[0] ?? "");
  const [className, setClassName] = useState(classes[0]);
  const [subject, setSubject] = useState(subjects[0]);
  const [reason, setReason] = useState("Faculty absence");
  const [selection, setSelection] = useState<number[]>([0,1,2,3,4]);
  const [labDraft, setLabDraft] = useState({ label: "Computer Programming Lab", dayOrder: 3, period: 1, className: classes[0], subject: "Python Programming", staff: facultyMembers.slice(0,2).join(", "), normalMinimum: 2, substitutionMinimum: 1, capacity: 60 });
  const [candidatePreview, setCandidatePreview] = useState<Allocation[]>([]);
  const [periodFilter, setPeriodFilter] = useState(1);
  const persist = (next: Store) => { setStore(next); try { localStorage.setItem("comsr.operations.v1", JSON.stringify(next)); } catch { onNotice("Browser storage is unavailable or full. Export your records before continuing."); } };
  const ranked = useMemo(() => facultyMembers.map(name => ({ name, ...(store.rules[name] ?? { rank: 999, eligibleSubjects: "", substitutionHours: 0, maxSubstitutionHours: 8 }) })).sort((a,b) => b.rank - a.rank || a.name.localeCompare(b.name)), [facultyMembers, store.rules]);
  const periodKey = (d: string, p: number) => d + "|" + p;
  const eligible = (name: string, target: string) => (store.rules[name]?.eligibleSubjects ?? "").split(",").map(v => v.trim().toLowerCase()).includes(target.toLowerCase());
  const updateRule = (name: string, patch: Partial<FacultyRule>) => persist({ ...store, rules: { ...store.rules, [name]: { ...(store.rules[name] ?? { rank: 1, eligibleSubjects: subjects.join(","), substitutionHours: 0, maxSubstitutionHours: 8 }), ...patch } }, audit: ["Faculty allocation policy updated for " + name + ".", ...store.audit] });
  const markAbsence = () => {
    if (!absentFaculty || selection.length === 0) { onNotice("Select a faculty member and at least one affected period."); return; }
    const duplicate = store.absences.some(a => a.date === date && a.faculty === absentFaculty && a.periods.some(p => selection.includes(p)));
    if (duplicate) { onNotice("An absence already exists for this faculty member and one or more selected periods on this date."); return; }
    const record: AbsenceRecord = { id: "ABS-" + Date.now(), date, dayOrder, faculty: absentFaculty, periods: [...selection].sort(), reason };
    persist({ ...store, absences: [record, ...store.absences], audit: ["Absence recorded for " + absentFaculty + " on " + date + ".", ...store.audit] });
    onNotice("Date-specific absence recorded. No leave request or approval workflow is created in this software.");
  };
  const generateCandidates = () => {
    const absence = store.absences.find(a => a.date === date && a.faculty === absentFaculty && a.periods.includes(periodFilter));
    if (!absence) { onNotice("Record the selected faculty absence for this date and period first."); return; }
    const labCandidates = store.labs.filter(l => l.dayOrder === dayOrder && l.period === periodFilter && l.staff.includes(absentFaculty) === false && l.staff.length > l.substitutionMinimum)
      .flatMap(l => l.staff.filter(n => n !== absentFaculty).map(name => ({ name, lab: l })))
      .filter(x => eligible(x.name, subject) && (store.rules[x.name]?.substitutionHours ?? 0) < (store.rules[x.name]?.maxSubstitutionHours ?? 8));
    const labNames = new Set(labCandidates.map(x => x.name));
    const availableCandidates = ranked.filter(x => x.name !== absentFaculty && !labNames.has(x.name) && eligible(x.name, subject) && (store.rules[x.name]?.substitutionHours ?? 0) < (store.rules[x.name]?.maxSubstitutionHours ?? 8) && !(store.busy[periodKey(date, periodFilter)] ?? []).includes(x.name));
    const orderedLab = labCandidates.sort((a,b) => (store.rules[b.name]?.rank ?? 0) - (store.rules[a.name]?.rank ?? 0));
    const orderedFree = availableCandidates.sort((a,b) => (store.rules[b.name]?.rank ?? 0) - (store.rules[a.name]?.rank ?? 0));
    const chosen = [...orderedLab.map(x => ({ name:x.name, source:"LAB" as const, lab:x.lab })), ...orderedFree.map(x => ({ name:x.name, source:"AVAILABLE" as const, lab:null }))][0];
    if (!chosen) { setCandidatePreview([]); onNotice("No eligible candidate passed the current lab, availability and workload checks. Manual review is required; no invalid assignment was created."); return; }
    const explanation = chosen.source === "LAB" ? "Lab-first policy: reassignment leaves " + chosen.lab!.staff.filter(n => n !== chosen.name).length + " faculty member(s), meeting the configured substitution minimum of " + chosen.lab!.substitutionMinimum + ". Junior-to-senior rank order applied." : "No eligible multi-staff lab candidate was available. Selected the most junior eligible available faculty member.";
    const proposal: Allocation = { id: "SUB-" + Date.now(), labId: chosen.lab?.id, absenceId: absence.id, date, dayOrder, period: periodFilter, className, subject, absentFaculty, substitute: chosen.name, source: chosen.source, status: "DRAFT", explanation };
    setCandidatePreview([proposal]);
    onNotice("A substitution draft was prepared. Review the reason and confirm before publishing.");
  };
  const publish = () => {
    if (!candidatePreview.length) return;
    const proposal = candidatePreview[0];
    const conflict = store.allocations.some(a => a.date === proposal.date && a.period === proposal.period && a.substitute === proposal.substitute && a.status === "PUBLISHED");
    if (conflict) { onNotice("Publication blocked: this faculty member already has a published substitution in the same period."); return; }
    const next = { ...store, labs: proposal.source === "LAB" && proposal.labId ? store.labs.map(l => l.id === proposal.labId ? { ...l, staff: l.staff.filter(name => name !== proposal.substitute) } : l) : store.labs, allocations: [ { ...proposal, status: "PUBLISHED" as const }, ...store.allocations ], rules: { ...store.rules, [proposal.substitute]: { ...store.rules[proposal.substitute], substitutionHours: store.rules[proposal.substitute].substitutionHours + 1 } }, audit: ["Published substitution " + proposal.id + " for " + proposal.substitute + ".", ...store.audit] };
    persist(next); setCandidatePreview([]); onNotice("Substitution published in the local operational record.");
  };
  const addLab = () => {
    const staff = labDraft.staff.split(",").map(s => s.trim()).filter(Boolean);
    if (!labDraft.label.trim() || staff.length < 2 || new Set(staff).size !== staff.length || staff.some(s => !facultyMembers.includes(s)) || labDraft.substitutionMinimum < 1 || labDraft.substitutionMinimum > labDraft.normalMinimum || labDraft.normalMinimum > staff.length || labDraft.capacity < 1) { onNotice("Check the lab name, at least two registered faculty, unique staff, capacity and staffing minimums."); return; }
    const lab: LabSession = { ...labDraft, id: "LAB-" + Date.now(), staff };
    persist({ ...store, labs: [lab, ...store.labs], audit: ["Lab session configured: " + lab.label + ".", ...store.audit] });
    onNotice("Laboratory session saved with separate normal and substitution staffing minimums.");
  };
  const cycleHours = store.allocations.filter(a => a.status === "PUBLISHED").reduce((n,a)=>n+1,0);
  const covered = store.allocations.filter(a => a.status === "PUBLISHED").length;
  const affected = store.absences.reduce((n,a)=>n+a.periods.length,0);
  const title = active === "Seniority" ? "Seniority & allocation policy" : active === "Absence" ? "Date-specific faculty absence" : active === "Substitution" ? "Substitution operations" : active === "Laboratories" ? "Laboratory staffing" : "Cycle analytics & audit";
  return <div className="ops-workspace">
    <div className="ops-heading"><div><div className="ops-kicker">COM SR INFOTECH · OPERATIONS CONTROL</div><h2>{title}</h2><p>Validated operational records · Day Orders 1–6 · Five teaching periods per Day Order</p></div><span className="ops-live"><i/> LOCAL WORKSPACE</span></div>
    {active === "Seniority" && <section className="ops-panel"><div className="ops-panel-title"><div><h3>Faculty substitution ranking</h3><p>Rank 1 is most senior. Larger rank numbers are more junior and are considered first.</p></div><ShieldCheck size={21}/></div><div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Faculty member</th><th>Rank</th><th>Seniority</th><th>Eligible subjects</th><th>Substitution hours</th><th>Maximum</th></tr></thead><tbody>{ranked.map(f=><tr key={f.name}><td><strong>{f.name}</strong></td><td><input aria-label={"Rank for "+f.name} type="number" min="1" max="999" value={f.rank} onChange={e=>updateRule(f.name,{rank:Math.max(1,Number(e.target.value)||1)})}/></td><td><span className={f.rank>=Math.max(...ranked.map(x=>x.rank))?"ops-tag junior":"ops-tag"}>{f.rank===Math.max(...ranked.map(x=>x.rank))?"Most junior":f.rank===1?"Most senior":"Ranked staff"}</span></td><td><input aria-label={"Eligible subjects for "+f.name} value={f.eligibleSubjects} onChange={e=>updateRule(f.name,{eligibleSubjects:e.target.value})}/></td><td>{f.substitutionHours}</td><td><input aria-label={"Maximum substitution hours for "+f.name} type="number" min="0" value={f.maxSubstitutionHours} onChange={e=>updateRule(f.name,{maxSubstitutionHours:Math.max(0,Number(e.target.value)||0)})}/></td></tr>)}</tbody></table></div><p className="ops-footnote">Comma-separated subject eligibility is an administrator-managed rule. Duplicate ranks are allowed; ties are resolved consistently by faculty name until the administrator changes the rank.</p></section>}
    {active === "Absence" && <section className="ops-panel"><div className="ops-panel-title"><div><h3>Record faculty absence</h3><p>The Timetable In-charge records the affected date and periods. Leave coordination happens outside this application.</p></div><CalendarDays size={21}/></div><div className="ops-form-grid"><label>Academic date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>Day Order<select value={dayOrder} onChange={e=>setDayOrder(Number(e.target.value))}>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>Day Order {n}</option>)}</select></label><label>Faculty member<select value={absentFaculty} onChange={e=>setAbsentFaculty(e.target.value)}>{facultyMembers.map(n=><option key={n}>{n}</option>)}</select></label><label>Internal reason<input value={reason} onChange={e=>setReason(e.target.value)} /></label></div><div className="ops-period-select"><strong>Affected periods</strong><div>{periodLabels.map((p,i)=><label key={p}><input type="checkbox" checked={selection.includes(i)} onChange={e=>setSelection(old=>e.target.checked?[...old,i]:old.filter(x=>x!==i))}/>{p}</label>)}</div><div className="ops-quick"><button onClick={()=>setSelection([0,1,2,3,4])}>Full day</button><button onClick={()=>setSelection([0,1,2])}>First half</button><button onClick={()=>setSelection([3,4])}>Second half</button><button onClick={()=>setSelection([])}>Clear</button></div></div><button className="ops-primary" onClick={markAbsence}>Save absence record</button><div className="ops-record-list"><h4>Recent absence records</h4>{store.absences.length===0?<p className="ops-empty">No date-specific absences recorded.</p>:store.absences.map(a=><article key={a.id}><div><strong>{a.faculty}</strong><span>{a.date} · DO{a.dayOrder} · {a.periods.map(p=>"H"+(p+1)).join(", ")}</span></div><small>{a.reason}</small></article>)}</div></section>}
    {active === "Substitution" && <><section className="ops-panel"><div className="ops-panel-title"><div><h3>Prepare a substitution</h3><p>Laboratory-first candidate selection, then junior-to-senior availability ranking.</p></div><ArrowRightLeft size={21}/></div><div className="ops-form-grid"><label>Academic date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>Day Order<select value={dayOrder} onChange={e=>setDayOrder(Number(e.target.value))}>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>{n}</option>)}</select></label><label>Absent faculty<select value={absentFaculty} onChange={e=>setAbsentFaculty(e.target.value)}>{facultyMembers.map(n=><option key={n}>{n}</option>)}</select></label><label>Period<select value={periodFilter} onChange={e=>setPeriodFilter(Number(e.target.value))}>{[0,1,2,3,4].map(n=><option key={n} value={n}>{periodLabels[n]}</option>)}</select></label><label>Class requiring cover<select value={className} onChange={e=>setClassName(e.target.value)}>{classes.map(c=><option key={c}>{c}</option>)}</select></label><label>Subject requiring cover<select value={subject} onChange={e=>setSubject(e.target.value)}>{subjects.map(s=><option key={s}>{s}</option>)}</select></label></div><button className="ops-primary" onClick={generateCandidates}>Find best eligible substitute</button>{candidatePreview.map(p=><div className="ops-proposal" key={p.id}><div><span className="ops-tag junior">{p.source==="LAB"?"LAB FACULTY PRIORITY":"AVAILABLE FACULTY"}</span><h3>{p.substitute}</h3><p>{p.explanation}</p><small>{p.className} · {p.subject} · DO{p.dayOrder} · {periodLabels[p.period]}</small></div><button className="ops-primary" onClick={publish}>Publish revised assignment</button></div>)}</section><section className="ops-panel"><div className="ops-panel-title"><div><h3>Published substitution register</h3><p>Separate from the approved regular timetable.</p></div><ClipboardList size={21}/></div>{store.allocations.filter(a=>a.status==="PUBLISHED").length===0?<p className="ops-empty">No substitutions published yet.</p>:store.allocations.filter(a=>a.status==="PUBLISHED").map(a=><article className="ops-register-row" key={a.id}><div><strong>{a.substitute} <span>covers {a.absentFaculty}</span></strong><small>{a.date} · DO{a.dayOrder} · {periodLabels[a.period]} · {a.subject}</small></div><span className="ops-tag">Published</span></article>)}</section></>}
    {active === "Laboratories" && <><section className="ops-panel"><div className="ops-panel-title"><div><h3>Configure a laboratory session</h3><p>Multiple classes may share a lab only within its capacity and resource constraints.</p></div><FlaskConical size={21}/></div><div className="ops-form-grid"><label>Lab name<input value={labDraft.label} onChange={e=>setLabDraft({...labDraft,label:e.target.value})}/></label><label>Day Order<select value={labDraft.dayOrder} onChange={e=>setLabDraft({...labDraft,dayOrder:Number(e.target.value)})}>{[1,2,3,4,5,6].map(n=><option key={n}>{n}</option>)}</select></label><label>Period<select value={labDraft.period} onChange={e=>setLabDraft({...labDraft,period:Number(e.target.value)})}>{[0,1,2,3,4].map(n=><option key={n} value={n}>{periodLabels[n]}</option>)}</select></label><label>Class<input value={labDraft.className} onChange={e=>setLabDraft({...labDraft,className:e.target.value})}/></label><label>Lab subject<input value={labDraft.subject} onChange={e=>setLabDraft({...labDraft,subject:e.target.value})}/></label><label>Faculty names (comma separated)<input value={labDraft.staff} onChange={e=>setLabDraft({...labDraft,staff:e.target.value})}/></label><label>Normal minimum staff<input type="number" min="2" value={labDraft.normalMinimum} onChange={e=>setLabDraft({...labDraft,normalMinimum:Number(e.target.value)})}/></label><label>Substitution minimum staff<input type="number" min="1" value={labDraft.substitutionMinimum} onChange={e=>setLabDraft({...labDraft,substitutionMinimum:Number(e.target.value)})}/></label><label>Lab capacity<input type="number" min="1" value={labDraft.capacity} onChange={e=>setLabDraft({...labDraft,capacity:Number(e.target.value)})}/></label></div><button className="ops-primary" onClick={addLab}>Save lab session</button></section><section className="ops-panel"><h3>Configured laboratory sessions</h3>{store.labs.map(l=><article className="ops-register-row" key={l.id}><div><strong>{l.label}</strong><small>DO{l.dayOrder} · {periodLabels[l.period]} · {l.className}</small><small>{l.staff.join(", ")} · Normal minimum {l.normalMinimum}; substitution minimum {l.substitutionMinimum}; capacity {l.capacity}</small></div><span className="ops-tag">{l.staff.length} staff</span></article>)}</section></>}
    {active === "Analytics" && <><div className="ops-metric-grid"><article><Gauge/><span>Absence-affected periods</span><strong>{affected}</strong></article><article><CheckCircle2/><span>Published cover periods</span><strong>{covered}</strong></article><article><Users/><span>Substitution hours logged</span><strong>{cycleHours}</strong></article><article><AlertTriangle/><span>Unfilled affected periods</span><strong>{Math.max(0,affected-covered)}</strong></article></div><section className="ops-panel"><div className="ops-panel-title"><div><h3>Faculty substitution workload</h3><p>Published additional periods, separate from regular teaching load.</p></div></div>{ranked.map(f=><div className="ops-load-row" key={f.name}><span>{f.name}</span><div><i style={{width:Math.min(100,(f.substitutionHours/Math.max(1,...ranked.map(x=>x.substitutionHours)))*100)+"%"}}/></div><strong>{f.substitutionHours} h</strong></div>)}<p className="ops-footnote">Cycle analytics are a live local summary at this stage. Six-Day-Order cycle closure, historical comparisons and exportable reports will be connected in a later milestone.</p></section><section className="ops-panel"><div className="ops-panel-title"><div><h3>Audit history</h3><p>Internal authorised records only.</p></div><ClipboardList size={21}/></div>{store.audit.map((entry,i)=><article className="ops-audit" key={i}><span>{i+1}</span>{entry}</article>)}</section></>}
  </div>;
}
