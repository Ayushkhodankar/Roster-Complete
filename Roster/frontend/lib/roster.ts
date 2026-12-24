import { createContext, useContext, useEffect, useState } from "react";

export const stages = [
  "APPLIED",
  "SCREENING",
  "INTERVIEW",
  "OFFER",
  "HIRED",
  "REJECTED",
] as const;
export type Stage = (typeof stages)[number];
export const stageName = (value: string) =>
  value.slice(0, 1).toUpperCase() + value.slice(1).toLowerCase();
export function readPage() {
  const hash = location.hash.slice(1);
  if (stages.some((stage) => stage === hash)) return hash as Stage;
  if (hash === "dashboard" || hash === "candidates" || hash === "starred")
    return hash;
  return "home" as const;
}
export type Page = ReturnType<typeof readPage>;
export type Candidate = {
  id: number;
  version: number;
  name: string;
  email: string;
  phone: string;
  jobTitle: string;
  location: string;
  experience: number;
  skills: string;
  stage: Stage;
  starred: boolean;
  notes: string;
  createdAt: string;
};
export type Summary = {
  counts: Record<Stage | "all" | "starred", number>;
  recent: {
    id: number;
    name: string;
    jobTitle: string;
    occurredAt: string;
    action: string;
  }[];
  days: { date: string; added: number; advanced: number }[];
};
export type Results = {
  items: Candidate[];
  total: number;
  page: number;
  size: number;
};
export type Filters = Record<string, string>;
export type Modal =
  | { type: "add" | "help" | "alerts" | "search" }
  | { type: "view"; id: number }
  | { type: "edit" | "delete"; candidate: Candidate }
  | {
      type: "filters";
      values: Filters;
      apply: (value: Filters) => void;
      fixedStage?: Stage;
    };
export const Workspace = createContext<{
  page: Page;
  summary?: Summary;
  error: string;
  revision: number;
  modal: Modal | null;
  open: (modal: Modal | null) => void;
  refresh: () => void;
  toast: (message: string) => void;
}>(null!);
export const useRoster = () => useContext(Workspace);
export class ApiError extends Error {
  constructor(
    message: string,
    public fields: Filters = {},
    public status = 0,
  ) {
    super(message);
  }
}
export async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch("/api/" + path, {
    method,
    signal,
    body: JSON.stringify(body),
    headers: {
      "X-Roster-Request": "1",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    if (
      res.status === 401 &&
      !path.startsWith("session") &&
      path !== "profile/password"
    ) {
      window.dispatchEvent(new Event("session-expired"));
    }
    throw new ApiError(
      data.message || "Unable to complete this request.",
      data.fields,
      res.status,
    );
  }
  if (res.status === 204) return undefined as T;
  if (res.headers.get("Content-Type")?.includes("text/csv"))
    return (await res.blob()) as T;
  return res.json();
}
export const message = (e: unknown) =>
  e instanceof ApiError
    ? e.message
    : "Couldn’t reach Roster. Check the local server.";
export function useData<T>(path: string | null, revision: number) {
  const [state, set] = useState<{ data?: T; error: string; pending: boolean }>({
    error: "",
    pending: true,
  });
  useEffect(() => {
    if (!path) return;
    const ctrl = new AbortController();
    set((old) => ({ ...old, error: "", pending: true }));
    request<T>(path, "GET", undefined, ctrl.signal)
      .then((data) => {
        if (!ctrl.signal.aborted) set({ data, pending: false, error: "" });
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) set({ error: message(e), pending: false });
      });
    return () => ctrl.abort();
  }, [path, revision]);
  return state;
}
export function useDebounce(text: string) {
  const [q, set] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => set(text.trim()), 180);
    return () => clearTimeout(timer);
  }, [text]);
  return q;
}
export function toggle(c: Candidate) {
  const { id, version, createdAt, ...fields } = c;
  return request<Candidate>(`candidates/${id}?version=${version}`, "PUT", {
    ...fields,
    starred: !c.starred,
  });
}
export const displayDate = (text: string) =>
  new Date(text).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const years = (n: number) => n + " " + (n === 1 ? "year" : "years");
export function relative(text: string) {
  const minutes = Math.floor((Date.now() - Date.parse(text)) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return minutes + "m ago";
  if (minutes < 1440) return Math.floor(minutes / 60) + "h ago";
  if (minutes < 10080) return Math.floor(minutes / 1440) + "d ago";
  return new Date(text).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}
