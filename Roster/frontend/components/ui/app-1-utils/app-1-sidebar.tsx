import {
  CircleHelp,
  LayoutDashboard,
  Star,
  UsersRound,
  ChevronRight,
  Search,
  LogIn,
} from "lucide-react";
import { stages, stageName, useRoster } from "@/lib/roster";
import { Sidebar } from "./sidebar";
import { Brand, Person } from "@/components/shared";
import { useAccount } from "@/lib/account";
import { AccountAvatar } from "../account-profile";

export function App1Sidebar() {
  const { page, summary, open } = useRoster();
  const { profile } = useAccount();
  const active = page === "home" ? "dashboard" : page;
  const counts = summary?.counts;
  return (
    <Sidebar>
      <div className="rail-head">
        <Brand />
      </div>
      <div className="rail-body">
        <button
          className="rail-find"
          title="Search candidates (/)"
          aria-label="Find candidates"
          onClick={() =>
            profile ? open({ type: "search" }) : (location.hash = "signin")
          }
        >
          <Search />
          <span>Search</span>
          <kbd>/</kbd>
        </button>
        <nav aria-label="Workspace">
          <a
            href="#dashboard"
            title="Dashboard"
            aria-current={active === "dashboard" ? "page" : undefined}
          >
            <LayoutDashboard />
            <span>Dashboard</span>
          </a>
          <a
            href="#candidates"
            title="Candidates"
            aria-current={active === "candidates" ? "page" : undefined}
          >
            <UsersRound />
            <span>Candidates</span>
            <small>{counts?.all}</small>
          </a>
          <a
            href="#starred"
            title="Starred"
            aria-current={active === "starred" ? "page" : undefined}
          >
            <Star />
            <span>Starred</span>
            <small>{counts?.starred}</small>
          </a>
          <h3 aria-label="Pipeline">
            <span>Pipeline</span>
          </h3>
          {!!counts?.all && (
            <div className="stage-track" aria-hidden>
              {stages.map(
                (s) =>
                  counts[s] > 0 && (
                    <span
                      key={s}
                      className={s}
                      style={{ flexGrow: counts[s] }}
                      title={stageName(s) + " · " + counts[s]}
                    />
                  ),
              )}
            </div>
          )}
          {stages.map((s) => (
            <a
              key={s}
              href={"#" + s}
              title={stageName(s) + (counts ? " · " + counts[s] : "")}
              aria-current={active === s ? "page" : undefined}
            >
              <i className={s} />
              <span>{stageName(s)}</span>
              <small>{counts?.[s]}</small>
            </a>
          ))}
        </nav>
        {profile && !!summary?.recent.length && (
          <section className="rail-recent">
            <h3>Recently updated</h3>
            {summary.recent.slice(0, 3).map((person) => (
              <button
                key={person.id}
                onClick={() => open({ type: "view", id: person.id })}
                title={person.name}
              >
                <Person person={person} />
                <span>{person.name}</span>
              </button>
            ))}
          </section>
        )}
      </div>
      <div className="rail-foot">
        <button
          className="side-help"
          aria-label="Help & shortcuts"
          title="Help & shortcuts"
          onClick={() => open({ type: "help" })}
        >
          <CircleHelp />
          <span>Help & shortcuts</span>
          <kbd>?</kbd>
        </button>
        {profile ? (
          <a
            href="#profile"
            className="rail-account"
            title="My profile"
            aria-label={"My profile · " + profile.displayName}
          >
            <AccountAvatar profile={profile} />
            <span>
              <b>{profile.displayName}</b>
              <small>{profile.jobTitle || "My profile"}</small>
            </span>
            <ChevronRight />
          </a>
        ) : (
          <a
            href="#signin"
            className="rail-account"
            title="Sign in"
            aria-label="Sign in to Roster"
          >
            <LogIn />
            <span>Sign in</span>
            <ChevronRight />
          </a>
        )}
      </div>
    </Sidebar>
  );
}
