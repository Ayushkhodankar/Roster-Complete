import { useState, useEffect, useCallback, useRef } from "react";
import { createRoot } from "react-dom/client";
import { setNonce } from "get-nonce";
import {
  readPage,
  useData,
  Workspace,
  Summary,
  Modal,
  stageName,
} from "@/lib/roster";
import App1 from "@/components/ui/app-1";
import { Landing } from "@/components/landing";
import { Modals } from "@/components/modals";
import "./styles.css";
import "./workspace.css";
import { AccountRouter, useAccount } from "@/components/account-router";
import "./mercury.css";
import "./theme.css";

// Radix uses react-remove-scroll to hold the page still behind an open dialog.
const nonce = document.querySelector<HTMLMetaElement>(
  'meta[name="roster-style"]',
)?.nonce;
if (nonce) setNonce(nonce);

function Roster() {
  const [page, setPage] = useState<ReturnType<typeof readPage>>(readPage);
  const [modal, open] = useState<Modal | null>(null);
  const [note, setNote] = useState("");
  const timer = useRef<number>(undefined);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((v) => v + 1), []);
  const { profile } = useAccount();
  const { data, error } = useData<Summary>(
    profile && page !== "home" ? "dashboard" : null,
    revision,
  );
  const summary = data;
  const toast = useCallback((message: string) => {
    setNote(message);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote(""), 3200);
  }, []);
  useEffect(() => {
    function go() {
      open(null);
      setPage(readPage());
      window.scrollTo(0, 0);
      refresh();
    }
    function key(e: KeyboardEvent) {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        document.querySelector('[role="dialog"]') ||
        (e.target as HTMLElement).matches("input,textarea,select")
      )
        return;
      if (!profile && (e.key === "/" || e.key === "n")) {
        e.preventDefault();
        location.hash = "signin";
        return;
      }
      if (e.key === "/") {
        e.preventDefault();
        open({ type: "search" });
      }
      if (e.key === "n") open({ type: "add" });
      if (e.key === "?") open({ type: "help" });
    }
    window.addEventListener("keydown", key);
    window.addEventListener("hashchange", go);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("hashchange", go);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh, profile]);
  useEffect(() => {
    document.title =
      page === "home"
        ? "Roster — Hiring in motion."
        : stageName(page) + " · Roster";
  }, [page]);
  return (
    <Workspace.Provider
      value={{ page, revision, refresh, summary, error, modal, open, toast }}
    >
      {page === "home" ? <Landing /> : <App1 />}
      {modal && <Modals key={modal.type} modal={modal} />}
      {note && (
        <div className="notice" role="status">
          {note}
        </div>
      )}
    </Workspace.Provider>
  );
}
createRoot(document.getElementById("root")!).render(
  <AccountRouter>
    <Roster />
  </AccountRouter>,
);
