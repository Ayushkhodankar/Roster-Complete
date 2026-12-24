import { useEffect, useState } from "react";
import { DropdownMenu as Menu } from "radix-ui";
import {
  Search,
  SlidersHorizontal,
  Plus,
  Download,
  List,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  Trash2,
  Pencil,
  Eye,
  X,
  ArrowDownUp,
} from "lucide-react";
import {
  Candidate,
  Results,
  Filters,
  request,
  useData,
  useDebounce,
  useRoster,
  displayDate,
  years,
  stages,
  stageName,
  message,
} from "@/lib/roster";
import { Failure, Person, StarButton, Status } from "./shared";
import { Button } from "./ui/button";

const filterLabels: Filters = {
  stage: "Stage",
  role: "Role",
  skill: "Skill",
  location: "Location",
  minYears: "Min years",
  maxYears: "Max years",
};
function Actions({ candidate: c }: { candidate: Candidate }) {
  const { open } = useRoster();
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={"Actions for " + c.name}
          onClick={(e) => e.stopPropagation()}
        >
          <Ellipsis />
        </Button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          className="action-menu"
          align="end"
          sideOffset={4}
          onClick={(e) => e.stopPropagation()}
        >
          <Menu.Item onSelect={() => open({ type: "view", id: c.id })}>
            <Eye />
            View profile
          </Menu.Item>
          <Menu.Item onSelect={() => open({ type: "edit", candidate: c })}>
            <Pencil />
            Edit candidate
          </Menu.Item>
          <Menu.Item
            className="red"
            onSelect={() => open({ type: "delete", candidate: c })}
          >
            <Trash2 />
            Delete
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
export function Directory() {
  const { open, page: section, revision, toast } = useRoster();
  const [search, setSearch] = useState("");
  const [filters, apply] = useState<Filters>({});
  const [sort, setSort] = useState("NEWEST");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState("10");
  const [grid, setGrid] = useState(false);
  const [busy, setBusy] = useState(false);
  const q = useDebounce(search);
  const fixedStage = stages.find((s) => s === section);
  const query = new URLSearchParams({
    ...filters,
    sort,
    q,
    page: String(page),
    size,
  });
  if (fixedStage) query.set("stage", fixedStage);
  if (section === "starred") query.set("starred", "true");
  const { data, error, pending } = useData<Results>(
    "candidates?" + query,
    revision,
  );
  const total = data?.total ?? 0;
  const pages = Math.ceil(total / Number(size));
  const filterCount = Object.keys(filters).length;
  useEffect(() => {
    if (!pending && data && page > Math.max(1, pages))
      setPage(Math.max(1, pages));
  }, [page, pages, pending, data]);
  function updateFilters(values: Filters) {
    apply(values);
    setPage(1);
  }
  function go(n: number) {
    setPage(n);
    window.scrollTo(0, 0);
  }
  async function exportCsv() {
    setBusy(true);
    try {
      const blob = await request<Blob>("candidates/export?" + query);
      const link = document.createElement("a");
      link.download = "roster-candidates.csv";
      link.href = URL.createObjectURL(blob);
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      toast("CSV download started");
    } catch (e) {
      toast(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="directory">
      <div className="directory-header">
        <h2>
          {total} {total === 1 ? "candidate" : "candidates"}
        </h2>
        <Button
          onClick={exportCsv}
          variant="outline"
          disabled={!total || busy || pending}
        >
          <Download />
          Export CSV
        </Button>
        <Button onClick={() => open({ type: "add" })}>
          <Plus />
          Add candidate
        </Button>
      </div>
      <div className="list-panel">
        <div className="tools">
          <label className="search-box">
            <Search />
            <input
              type="search"
              placeholder="Name, role, email or skill"
              maxLength={120}
              value={search}
              aria-label="Search directory"
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <Button
            variant="outline"
            onClick={() =>
              open({
                type: "filters",
                values: filters,
                apply: updateFilters,
                fixedStage,
              })
            }
          >
            <SlidersHorizontal />
            Filters {filterCount || ""}
          </Button>
          <label className="sort">
            <ArrowDownUp />
            <select
              aria-label="Sort order"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
            >
              <option value="NEWEST">Newest first</option>
              <option value="OLDEST">Oldest first</option>
              <option value="NAME">Name A–Z</option>
              <option value="EXPERIENCE">Experience</option>
            </select>
          </label>
          <div className="switch">
            {[List, LayoutGrid].map((Icon, i) => (
              <button
                key={i}
                aria-label={i ? "Grid view" : "List view"}
                aria-pressed={grid === !!i}
                onClick={() => setGrid(!!i)}
              >
                <Icon />
              </button>
            ))}
          </div>
        </div>
        {!!filterCount && (
          <div className="chips">
            {Object.entries(filters).map(([k, v]) => (
              <button
                key={k}
                onClick={() => {
                  const next = { ...filters };
                  delete next[k];
                  updateFilters(next);
                }}
              >
                {filterLabels[k]} · {k === "stage" ? stageName(v) : v}
                <X />
              </button>
            ))}
            <button onClick={() => updateFilters({})}>Clear filters</button>
          </div>
        )}
        {error ? (
          <Failure error={error} />
        ) : !data ? (
          <p className="empty">Loading…</p>
        ) : !total ? (
          <section className="empty">
            <h3>
              {q || filterCount
                ? "No matching candidates"
                : section === "starred"
                  ? "No starred candidates"
                  : "No candidates yet"}
            </h3>
            {q || filterCount ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  updateFilters({});
                }}
              >
                Clear search and filters
              </Button>
            ) : section === "starred" ? (
              <a href="#candidates">Browse candidates</a>
            ) : (
              <Button onClick={() => open({ type: "add" })}>
                Add candidate
              </Button>
            )}
          </section>
        ) : (
          <>
            <div
              className={grid ? "records tiles" : "records"}
              aria-busy={pending}
            >
              {!grid && (
                <div className="record headings">
                  <span />
                  <span>Candidate</span>
                  <span>Role</span>
                  <span className="city">Location</span>
                  <span className="exp">Experience</span>
                  <span>Stage</span>
                  <span className="date">Date added</span>
                </div>
              )}
              {data.items.map((c) => (
                <article
                  className="record"
                  key={c.id}
                  onClick={() => open({ type: "view", id: c.id })}
                >
                  <StarButton candidate={c} />
                  <button className="identity">
                    <Person person={c} />
                    <span>
                      <b>{c.name}</b>
                      <small>{c.email}</small>
                    </span>
                  </button>
                  <span className="job">{c.jobTitle}</span>
                  <span className="city">{c.location}</span>
                  <span className="exp">{years(c.experience)}</span>
                  <Status stage={c.stage} />
                  <span className="date">{displayDate(c.createdAt)}</span>
                  <Actions candidate={c} />
                </article>
              ))}
            </div>
            <footer className="pager">
              <label>
                Rows{" "}
                <select
                  aria-label="Rows per page"
                  value={size}
                  onChange={(e) => {
                    setSize(e.target.value);
                    setPage(1);
                  }}
                >
                  {[10, 20, 50].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <span>
                Page {page} of {pages}
              </span>
              <Button
                size="icon-sm"
                variant="outline"
                disabled={page <= 1}
                aria-label="Previous page"
                onClick={() => go(page - 1)}
              >
                <ChevronLeft />
              </Button>
              <Button
                size="icon-sm"
                variant="outline"
                disabled={page >= pages}
                aria-label="Next page"
                onClick={() => go(page + 1)}
              >
                <ChevronRight />
              </Button>
            </footer>
          </>
        )}
      </div>
    </main>
  );
}
