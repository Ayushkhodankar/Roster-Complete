import { FormEvent, useState } from "react";
import { Pencil, Trash2, Search, ChevronRight } from "lucide-react";
import {
  Candidate,
  stages,
  stageName,
  Modal,
  useRoster,
  years,
  displayDate,
  request,
  ApiError,
  message,
  Filters,
  useData,
  useDebounce,
  Results,
} from "@/lib/roster";
import { Dialog, DialogTitle, DialogContent } from "./ui/dialog";
import { Button } from "./ui/button";
import { Failure, Person, StarButton, Status } from "./shared";
import { Activity } from "./ui/app-1";

const titles = {
  add: "Add candidate",
  edit: "Edit candidate",
  delete: "Delete candidate?",
  view: "Candidate profile",
  filters: "Filters",
  search: "Search candidates",
  alerts: "Recent activity",
  help: "Help & shortcuts",
};
export function Modals({ modal: m }: { modal: Modal }) {
  const { open, summary, error } = useRoster();
  return (
    <Dialog
      open
      onOpenChange={(show) => {
        if (!show) open(null);
      }}
    >
      <DialogContent aria-describedby={undefined} className="sheet">
        <DialogTitle>{titles[m.type]}</DialogTitle>
        {m.type === "search" && <QuickSearch />}
        {m.type === "filters" && <FilterForm {...m} />}
        {m.type === "view" && <Profile id={m.id} />}
        {(m.type === "edit" || m.type === "add") && (
          <Editor candidate={m.type === "edit" ? m.candidate : undefined} />
        )}
        {m.type === "delete" && <Delete candidate={m.candidate} />}
        {m.type === "alerts" &&
          (error ? (
            <Failure error={error} />
          ) : (
            <Activity recent={summary?.recent || []} />
          ))}
        {m.type === "help" && (
          <div className="guide">
            <p>
              Select a dashboard card to open a stage. In Candidates, combine
              search with filters for role, location, skill and experience.
            </p>
            <p>
              Open a profile to edit its stage or star it for later. Export CSV
              includes notes and contact details for all matching pages, up to
              5,000 records.
            </p>
            {[
              ["Search candidates", "/"],
              ["Add candidate", "N"],
              ["Help", "?"],
              ["Close a panel", "Esc"],
            ].map(([text, key]) => (
              <div key={text}>
                {text}
                <kbd>{key}</kbd>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
function QuickSearch() {
  const [q, set] = useState("");
  const { open, revision } = useRoster();
  const { data, error } = useData<Results>(
    "candidates?size=6&q=" + encodeURIComponent(useDebounce(q)),
    revision,
  );
  return (
    <div className="finder">
      <label className="search-box">
        <Search />
        <input
          autoFocus
          placeholder="Name, email, location, phone, role or skill"
          type="search"
          value={q}
          onChange={(e) => set(e.target.value)}
          maxLength={120}
        />
      </label>
      {error ? (
        <Failure error={error} />
      ) : (
        data?.items.map((c) => (
          <button key={c.id} onClick={() => open({ type: "view", id: c.id })}>
            <Person person={c} />
            <span>
              <b>{c.name}</b>
              <small>
                {c.jobTitle} · {c.location}
              </small>
            </span>
            <ChevronRight />
          </button>
        ))
      )}
      {!data?.items.length && data && <p>No matching candidates</p>}
    </div>
  );
}
function Profile({ id }: { id: number }) {
  const { open, revision } = useRoster();
  const { data: c, error } = useData<Candidate>("candidates/" + id, revision);
  if (error) return <Failure error={error} />;
  if (!c) return <p>Loading…</p>;
  return (
    <section className="profile">
      <header>
        <Person person={c} />
        <span>
          <h3>{c.name}</h3>
          <p>{c.jobTitle}</p>
        </span>
        <StarButton candidate={c} />
      </header>
      <dl>
        <dt>Stage</dt>
        <dd>
          <Status stage={c.stage} />
        </dd>
        {[
          ["Email", c.email],
          ["Phone", c.phone],
          ["Location", c.location],
          ["Experience", years(c.experience)],
          ["Date added", displayDate(c.createdAt)],
          ["Skills", c.skills],
          ["Notes", c.notes],
        ].map(([k, v]) => (
          <div className="contents" key={k}>
            <dt>{k}</dt>
            <dd>{v || "—"}</dd>
          </div>
        ))}
      </dl>
      <footer>
        <Button
          className="red mr-auto"
          variant="ghost"
          onClick={() => open({ type: "delete", candidate: c })}
        >
          <Trash2 />
          Delete
        </Button>
        <Button onClick={() => open({ type: "edit", candidate: c })}>
          <Pencil />
          Edit candidate
        </Button>
      </footer>
    </section>
  );
}
function Delete({ candidate: c }: { candidate: Candidate }) {
  const { toast, refresh, open } = useRoster();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    setBusy(true);
    try {
      await request("candidates/" + c.id + "?version=" + c.version, "DELETE");
      toast("Candidate deleted");
      open(null);
    } catch (err) {
      setError(message(err));
      setBusy(false);
    } finally {
      refresh();
    }
  }
  return (
    <div>
      <p>
        This will permanently remove <b>{c.name}</b> and their notes.
      </p>
      {error && (
        <p className="red" role="alert">
          {error}
        </p>
      )}
      <footer>
        <Button autoFocus variant="outline" onClick={() => open(null)}>
          Cancel
        </Button>
        <Button variant="destructive" disabled={busy} onClick={remove}>
          Delete candidate
        </Button>
      </footer>
    </div>
  );
}
function StageSelect({ value, filter }: { value?: string; filter?: boolean }) {
  return (
    <label>
      Stage
      <select name="stage" defaultValue={value}>
        {filter && <option value="">Any stage</option>}
        {stages.map((s) => (
          <option key={s} value={s}>
            {stageName(s)}
          </option>
        ))}
      </select>
    </label>
  );
}
function Editor({ candidate: c }: { candidate?: Candidate }) {
  const { page, toast, open, refresh } = useRoster();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Filters>({});
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    const body = {
      ...Object.fromEntries(values),
      experience: Number(values.get("experience")),
      starred: values.has("starred"),
    };
    setBusy(true);
    setErrors({});
    setError("");
    try {
      const saved = await request<Candidate>(
        c ? "candidates/" + c.id + "?version=" + c.version : "candidates",
        c ? "PUT" : "POST",
        body,
      );
      refresh();
      toast(c ? "Changes saved" : "Candidate added");
      open({ type: "view", id: saved.id });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields);
        if (err.status === 409) refresh();
      }
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }
  function input(
    name:
      | "name"
      | "email"
      | "jobTitle"
      | "location"
      | "experience"
      | "skills"
      | "phone",
    label: string,
    placeholder: string,
    type = "text",
    maxLength = 100,
  ) {
    const required = name !== "skills" && name !== "phone";
    return (
      <label>
        {label}
        {required ? " *" : ""}
        <input
          type={type}
          name={name}
          defaultValue={c?.[name]}
          required={required}
          placeholder={placeholder}
          maxLength={maxLength}
          min={0}
          max={80}
          aria-invalid={!!errors[name]}
        />
        {errors[name] && <small className="red">{errors[name]}</small>}
      </label>
    );
  }
  return (
    <form onSubmit={save} className="editor">
      {input("name", "Full name", "Full name")}
      {input("email", "Email", "name@example.com", "email", 254)}
      {input("phone", "Phone", "Include country code", "tel", 30)}
      <div className="pair">
        {input("jobTitle", "Role", "Backend Engineer")}
        {input("location", "Location", "City or remote")}
        {input("experience", "Experience (years)", "0", "number")}
        <StageSelect
          value={c?.stage || stages.find((s) => s === page) || "APPLIED"}
        />
      </div>
      {input("skills", "Skills", "Java, SQL, Spring Boot", "text", 300)}
      <label>
        Notes
        <textarea
          rows={3}
          maxLength={2000}
          name="notes"
          defaultValue={c?.notes}
          placeholder="Add a note"
        />
      </label>
      <label className="check">
        <input type="checkbox" name="starred" defaultChecked={c?.starred} />
        Star this candidate
      </label>
      {error && (
        <p className="red" role="alert">
          {error}
        </p>
      )}
      <footer>
        <Button variant="outline" type="button" onClick={() => open(null)}>
          Cancel
        </Button>
        <Button disabled={busy}>
          {busy ? "Saving…" : c ? "Save changes" : "Add candidate"}
        </Button>
      </footer>
    </form>
  );
}
function FilterForm({
  values,
  apply,
  fixedStage,
}: Extract<Modal, { type: "filters" }>) {
  const { open } = useRoster();
  const [error, setError] = useState("");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const next: Filters = {};
    new FormData(e.currentTarget).forEach((v, k) => {
      if (String(v).trim()) next[k] = String(v).trim();
    });
    if (Number(next.minYears) > Number(next.maxYears))
      return setError("Minimum experience cannot exceed maximum experience.");
    apply(next);
    open(null);
  }
  return (
    <form onSubmit={submit} className="editor">
      {fixedStage ? (
        <p>Within {stageName(fixedStage)}</p>
      ) : (
        <StageSelect filter value={values.stage} />
      )}
      {["role", "location", "skill"].map((key) => (
        <label key={key}>
          {stageName(key)}
          <input
            name={key}
            maxLength={100}
            defaultValue={values[key]}
            placeholder={"Any " + key}
          />
        </label>
      ))}
      <div className="pair">
        {["minYears", "maxYears"].map((key, i) => (
          <label key={key}>
            {i ? "Max. years" : "Min. years"}
            <input
              type="number"
              min={0}
              max={80}
              name={key}
              defaultValue={values[key]}
            />
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="red">
          {error}
        </p>
      )}
      <footer>
        <Button
          variant="outline"
          type="button"
          onClick={() => {
            apply({});
            open(null);
          }}
        >
          Clear filters
        </Button>
        <Button>Apply filters</Button>
      </footer>
    </form>
  );
}
