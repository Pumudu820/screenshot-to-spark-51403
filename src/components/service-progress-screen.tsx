import { useState } from "react";
import { AlertCircle, ArrowDownToLine, ArrowUpRight, CalendarDays, CarFront, Check, CheckCheck, ChevronDown, Clock3, Gauge, Info, Mail, Phone, RefreshCw, Search, ShieldCheck, Wrench, ClipboardList, Hash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ServiceImageViewer } from "@/components/service-image-viewer";
import { stages, type ServiceJob, type ServiceTask, type TaskStatus } from "@/lib/service-progress";
import logo from "@/assets/workroo-logo.svg.asset.json";

const stageLabels = ["Received", "Inspection", "Service & repair", "Quality check", "Ready"];
const stageIcons = [ArrowDownToLine, Search, Wrench, CheckCheck, CarFront];
const statusLabels: Record<TaskStatus, string> = { pending: "Not started", "in-progress": "In progress", done: "Done" };
const stageHeadlines = { received: "Your vehicle has arrived", inspection: "We’re inspecting your vehicle", repair: "Work is underway", testing: "Final quality checks", completed: "Ready to collect" };
const stageMessages = { received: "It’s checked in and next in line for inspection.", inspection: "Your technician is checking everything over.", repair: "Your technician is working through the tasks below.", testing: "We’re making sure everything runs just right.", completed: "All done — you can pick up your vehicle." };
const statusOrder: Record<TaskStatus, number> = { "in-progress": 0, pending: 1, done: 2 };

function dateLabel(value: string, includeTime = true) {
  if (!value) return "Not confirmed yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric", month: "short", ...(includeTime ? { hour: "numeric", minute: "2-digit" } : {}) }).format(date);
}
function timeLabel(value: string) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(date);
}

function Status({ status }: { status: TaskStatus }) {
  return <span className={`status-badge status-${status}`}>{status === "done" ? <Check size={12} /> : <span className="status-dot" />}{statusLabels[status]}</span>;
}

export function ServiceProgressScreen({ job, demo, loading, error, refreshing, onRefresh }: { job: ServiceJob | null; demo: boolean; loading: boolean; error: string | null; refreshing: boolean; onRefresh: () => void }) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(job?.tasks.filter((task) => task.status === "in-progress").map((task) => task.id) ?? []));
  const [viewer, setViewer] = useState<{ task: ServiceTask; index: number } | null>(null);
  const tasks = [...(job?.tasks ?? [])].sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);
  const completed = tasks.filter((task) => task.status === "done").length;
  const percent = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  const current = job ? stages.indexOf(job.currentStage) : 0;
  const allExpanded = tasks.length > 0 && tasks.every((task) => expanded.has(task.id));
  function toggle(id: string) { setExpanded((previous) => { const next = new Set(previous); if (next.has(id)) next.delete(id); else next.add(id); return next; }); }
  const pickupTime = job ? timeLabel(job.pickUp) : null;

  return <div className="service-app">
    <header className="site-header"><div className="header-inner"><a href="/" aria-label="Workroo home"><img className="brand-logo" src={logo.url} alt="Workroo" /></a><span className="header-title">Service progress</span><span className="header-chip"><ShieldCheck size={14} />Private link</span></div></header>
    <main className="page-container">
      {demo && <div className="demo-banner" role="note"><Info size={18} /><span>This is an example. Open the link from your workshop to see your own vehicle.</span></div>}
      {loading ? <div className="loading-state" aria-busy="true" aria-label="Loading service details">{[1, 2, 3].map((n) => <div className="loading-block" key={n} />)}</div>
      : error || !job ? <div className="card service-error" role="alert"><AlertCircle size={36} /><h2>We couldn’t load your service</h2><p>{error || "Please open the service link sent by your workshop."}</p><Button onClick={onRefresh}><RefreshCw />Try again</Button></div>
      : <>
        <section className="card status-hero" aria-labelledby="status-title" aria-live="polite">
          <div className="hero-top">
            <div><p className="hero-greeting">Hi {job.customerName.split(" ")[0]},</p><h1 id="status-title" className="hero-title">{stageHeadlines[job.currentStage]}</h1><p className="hero-message">{stageMessages[job.currentStage]}</p></div>
            <div className="hero-eta"><span className="label">{current === 4 ? "Ready since" : "Estimated ready"}</span><strong>{pickupTime ?? "To be confirmed"}</strong><span>{job.pickUp ? dateLabel(job.pickUp, false) : "We’ll let you know"}</span></div>
          </div>
          {tasks.length > 0 && <div className="progress-meter"><div className="progress-meter-row"><span><strong>{completed} of {tasks.length}</strong> tasks done</span><strong>{percent}%</strong></div><div className="progress-bar" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Tasks completed"><span style={{ width: `${percent}%` }} /></div></div>}
          <ol className="stage-tracker" aria-label="Service stages">{stages.map((stage, index) => { const Icon = stageIcons[index] ?? Wrench; const state = index < current ? "complete" : index === current ? "active" : "upcoming"; return <li key={stage} className={`stage ${state}`} aria-current={state === "active" ? "step" : undefined}><span className="stage-icon">{state === "complete" ? <Check size={18} /> : <Icon size={18} />}</span><div><strong>{stageLabels[index]}</strong><span className="stage-state">{state === "complete" ? "Done" : state === "active" ? "Now" : "Next"}</span></div></li>; })}</ol>
          <div className="hero-footer"><span><span className="live-dot" />{job.updatedAt ? `Updated ${dateLabel(job.updatedAt)}` : "Waiting for the next update"}</span>{!demo && <Button variant="outline" size="sm" onClick={onRefresh} disabled={refreshing}><RefreshCw className={refreshing ? "spinning" : ""} />{refreshing ? "Checking…" : "Check for updates"}</Button>}</div>
        </section>

        <div className="service-columns">
          <section className="card section-pad" aria-labelledby="tasks-title">
            <div className="section-head"><div><h2 id="tasks-title">What we’re doing</h2><p>Tap a task to see notes and photos from your technician.</p></div>{tasks.length > 1 && <Button variant="ghost" size="sm" onClick={() => setExpanded(allExpanded ? new Set() : new Set(tasks.map((task) => task.id)))}>{allExpanded ? "Collapse all" : "Expand all"}<ChevronDown className={allExpanded ? "rotated" : ""} /></Button>}</div>
            <div className="task-list">{tasks.length === 0 && <div className="empty-tasks"><ClipboardList /><p>No tasks have been added yet.</p></div>}{tasks.map((task) => {
              const isOpen = expanded.has(task.id);
              const photos = task.notes.flatMap((note) => note.images);
              return <article className={`task-card task-${task.status}`} key={task.id}>
                <Button variant="ghost" className="task-trigger" aria-expanded={isOpen} aria-controls={`updates-${task.id}`} onClick={() => toggle(task.id)}>
                  <span className="task-symbol" aria-hidden="true">{task.status === "done" ? <Check size={18} /> : task.status === "in-progress" ? <Wrench size={18} /> : <Clock3 size={18} />}</span>
                  <span className="task-name"><strong>{task.title}</strong>{task.description && <span className="task-description">{task.description}</span>}</span>
                  <span className="task-side"><Status status={task.status} />{photos.length > 0 && <span className="task-description">{photos.length} photo{photos.length === 1 ? "" : "s"}</span>}<ChevronDown className={isOpen ? "rotated" : ""} size={18} /></span>
                </Button>
                {isOpen && <div className="task-updates" id={`updates-${task.id}`}>{task.notes.length === 0 ? <p className="no-updates">No notes yet — we’ll add them as we go.</p> : task.notes.map((note) => <div className="update-entry" key={note.id}><div className="update-meta"><strong>{note.author || "Workshop team"}</strong><time dateTime={note.timestamp}>{dateLabel(note.timestamp)}</time></div><p>{note.text || "Service update added."}</p>{note.images.length > 0 && <div className="update-photos">{note.images.map((image) => <Button variant="ghost" className="photo-button" key={image.id} aria-label={`Open photo: ${image.caption || task.title}`} onClick={() => setViewer({ task, index: photos.indexOf(image) })}><img src={image.thumbnailUrl} alt={image.caption || task.title} loading="lazy" /><span><ArrowUpRight size={14} /></span></Button>)}</div>}</div>)}</div>}
              </article>;
            })}</div>
          </section>

          <aside className="side-stack">
            <section className="card section-pad" aria-labelledby="tech-title"><h2 id="tech-title" className="label" style={{ margin: "0 0 12px" }}>Your technician</h2><div className="technician-profile"><div className="technician-avatar" aria-hidden="true">{job.mechanic.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</div><div><strong>{job.mechanic.name}</strong><span>{job.mechanic.name === "Unassigned" ? "Being assigned" : "Looking after your vehicle"}</span></div></div>
              <div className="contact-actions">{job.mechanic.phone && <Button asChild><a href={`tel:${job.mechanic.phone}`}><Phone />Call technician</a></Button>}{job.mechanic.email && <Button variant="outline" asChild><a href={`mailto:${job.mechanic.email}`}><Mail />Send an email</a></Button>}{!job.mechanic.phone && !job.mechanic.email && <p className="task-description" style={{ margin: 0 }}>Questions? Reply to the message your workshop sent you.</p>}</div>
            </section>
            <section className="card section-pad" aria-labelledby="vehicle-title"><h2 id="vehicle-title" className="label" style={{ margin: "0 0 12px" }}>Vehicle & booking</h2>
              <div className="vehicle-row"><div className="vehicle-icon"><CarFront size={26} strokeWidth={1.6} /></div><div><h3>{[job.vehicle.make, job.vehicle.model].filter(Boolean).join(" ") || "Your vehicle"}</h3><p>{[job.vehicle.year, job.vehicle.color].filter(Boolean).join(" · ") || job.customerName}</p>{job.vehicle.registration && <span className="registration">{job.vehicle.registration}</span>}</div></div>
              <dl className="service-details">
                <div><ClipboardList size={16} /><div><dt>Service requested</dt><dd>{job.description || "—"}</dd></div></div>
                {job.note && <div><Info size={16} /><div><dt>Your note</dt><dd>{job.note}</dd></div></div>}
                <div><ArrowDownToLine size={16} /><div><dt>Dropped off</dt><dd>{dateLabel(job.dropOff)}</dd></div></div>
                <div><CalendarDays size={16} /><div><dt>Estimated collection</dt><dd>{dateLabel(job.pickUp)}</dd></div></div>
                {job.odometer && <div><Gauge size={16} /><div><dt>Odometer</dt><dd>{Number.isNaN(Number(job.odometer)) ? job.odometer : Number(job.odometer).toLocaleString()} km</dd></div></div>}
                <div><Hash size={16} /><div><dt>Job reference</dt><dd>{job.code}</dd></div></div>
                {job.vehicle.vin && <div><Hash size={16} /><div><dt>VIN</dt><dd>{job.vehicle.vin}</dd></div></div>}
              </dl>
            </section>
          </aside>
        </div>
        <footer className="page-footer">Powered by <img src={logo.url} alt="Workroo" /></footer>
        {job.mechanic.phone && <div className="mobile-cta"><Button asChild size="lg"><a href={`tel:${job.mechanic.phone}`}><Phone />Call technician</a></Button></div>}
      </>}
    </main>{viewer && <ServiceImageViewer task={viewer.task} initialIndex={viewer.index} onClose={() => setViewer(null)} />}
  </div>;
}
