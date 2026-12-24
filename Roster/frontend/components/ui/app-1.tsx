"use client";

import {
  UsersRound,
  Bell,
  Search,
  CalendarDays,
  FileCheck2,
  UserRoundCheck,
  Plus,
  ChevronRight,
} from "lucide-react";
import { useAccount } from "../account-router";
import { AccountAvatar } from "./account-profile";
import { ThemeToggle } from "../theme-toggle";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "./card";
import { Button } from "./button";

import { Progress } from "./progress";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "./app-1-utils/sidebar";
import { App1Sidebar } from "./app-1-utils/app-1-sidebar";

import { Summary, stageName, stages, useRoster, relative } from "@/lib/roster";
import { Failure, Person } from "@/components/shared";
import { Directory } from "@/components/directory";

import { lazy, Suspense } from "react";
const Trends = lazy(() => import("./trends"));
const stats = [
  {
    key: "all",
    label: "Total candidates",
    icon: UsersRound,
    route: "candidates",
    color: "APPLIED",
  },
  {
    key: "INTERVIEW",
    label: "Interviews",
    icon: CalendarDays,
    route: "INTERVIEW",
    color: "INTERVIEW",
  },
  {
    key: "OFFER",
    label: "Offers",
    icon: FileCheck2,
    route: "OFFER",
    color: "OFFER",
  },
  {
    key: "HIRED",
    label: "Hired",
    icon: UserRoundCheck,
    route: "HIRED",
    color: "HIRED",
  },
] as const;
function Metrics({ counts, days }: Summary) {
  const added = days.slice(-7).reduce((total, d) => total + d.added, 0);
  return (
    <div className="metrics">
      {stats.map((stat) => (
        <a href={"#" + stat.route} key={stat.key} className={stat.color}>
          <Card>
            <CardHeader>
              <CardTitle>{stat.label}</CardTitle>
              <span className="metric-icon">
                <stat.icon aria-hidden />
              </span>
            </CardHeader>
            <CardContent>
              <strong>{counts[stat.key]}</strong>
              <small>
                {stat.key === "all" ? (
                  <>{added} added in 7 days</>
                ) : (
                  <>
                    {counts.all
                      ? Math.round((100 * counts[stat.key]) / counts.all)
                      : 0}
                    % of candidates
                  </>
                )}
              </small>
            </CardContent>
          </Card>
        </a>
      ))}
    </div>
  );
}
export function Activity({ recent }: { recent: Summary["recent"] }) {
  const { open } = useRoster();
  if (!recent.length)
    return (
      <p className="muted">Activity will appear when you add a candidate.</p>
    );
  return (
    <ol className="activity">
      {recent.map((person) => (
        <li key={person.id}>
          <button onClick={() => open({ type: "view", id: person.id })}>
            <Person person={person} />
            <span>
              <b>{person.name}</b>
              <small>{person.action}</small>
            </span>
            <time
              dateTime={person.occurredAt}
              title={new Date(person.occurredAt).toLocaleString()}
            >
              {relative(person.occurredAt)}
            </time>
            <ChevronRight />
          </button>
        </li>
      ))}
    </ol>
  );
}
function Dashboard() {
  const { summary, error } = useRoster();
  const { profile } = useAccount();
  if (error) return <Failure error={error} />;
  if (!summary)
    return (
      <p role="status" className="empty">
        Loading dashboard…
      </p>
    );
  const { counts } = summary;
  return (
    <main className="dash">
      <Metrics {...summary} />
      <Suspense
        fallback={
          <Card className="trend-chart" role="status">
            Loading chart…
          </Card>
        }
      >
        <Trends days={summary.days} />
      </Suspense>
      {profile && (
        <div className="lower">
          <Card className="pipeline">
            <CardHeader>
              <CardTitle>Hiring pipeline</CardTitle>
              <CardDescription>
                Share of candidates at each stage
              </CardDescription>
            </CardHeader>
            <CardContent>
              {stages.map((stage) => (
                <a href={"#" + stage} key={stage} className={stage}>
                  <span>{stageName(stage)}</span>
                  <Progress
                    aria-label={stageName(stage)}
                    value={counts.all ? (counts[stage] / counts.all) * 100 : 0}
                  />
                  <b>{counts[stage]}</b>
                  <ChevronRight />
                </a>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Recent activity</CardTitle>
              <CardDescription>Latest change to each profile</CardDescription>
            </CardHeader>
            <CardContent>
              <Activity recent={summary.recent} />
            </CardContent>
          </Card>
        </div>
      )}
    </main>
  );
}
export function App1() {
  const { page, open, summary } = useRoster();
  const { profile } = useAccount();
  const dashboard = page === "dashboard";
  const latest = summary?.recent[0]?.occurredAt;
  return (
    <SidebarProvider>
      <App1Sidebar />
      <SidebarInset>
        <header className="appbar">
          <SidebarTrigger />
          <h1>{dashboard ? "Dashboard" : stageName(page)}</h1>
          <div className="app-tools">
            {dashboard && (
              <Button
                aria-label="Add candidate"
                className="primary-action"
                onClick={() => open({ type: "add" })}
              >
                <Plus />
                <span>Add candidate</span>
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Search candidates"
              title="Search candidates"
              onClick={() =>
                profile ? open({ type: "search" }) : (location.hash = "signin")
              }
            >
              <Search />
            </Button>
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Notifications"
              title="Recent changes"
              className="bell"
              onClick={() => {
                if (!profile) {
                  location.hash = "signin";
                  return;
                }
                if (latest) localStorage.setItem("seen", latest);
                open({ type: "alerts" });
              }}
            >
              <Bell />
              {latest && latest !== localStorage.getItem("seen") && <i />}
            </Button>
            <a aria-label="My profile" title="My profile" href="#profile">
              <AccountAvatar profile={profile} />
            </a>
          </div>
        </header>
        {dashboard ? <Dashboard /> : <Directory key={page} />}
      </SidebarInset>
    </SidebarProvider>
  );
}
export default App1;
