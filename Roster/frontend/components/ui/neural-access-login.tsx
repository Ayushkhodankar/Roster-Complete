import { useEffect, useRef, useState, FormEvent, ReactNode } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Pause, Play } from "lucide-react";
import { Brand } from "../shared";
import { ThemeToggle } from "../theme-toggle";
import { useAccount, Session } from "@/lib/account";
import { ApiError, message, request } from "@/lib/roster";

export function MercuryScene({
  children,
  profile = false,
}: {
  children: ReactNode;
  profile?: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    if (paused) return;
    let frame = 0;
    function move(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      const x = (e.clientX / window.innerWidth - 0.5) * 42;
      const y = (e.clientY / window.innerHeight - 0.5) * 40;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        stage.current?.style.setProperty("--mx", x + "px");
        stage.current?.style.setProperty("--my", y + "px");
      });
    }
    window.addEventListener("pointermove", move);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
    };
  }, [paused]);
  return (
    <div
      className={
        "mercury" + (paused ? " still" : "") + (profile ? " account-view" : "")
      }
    >
      <svg className="mercury-defs" aria-hidden="true">
        <defs>
          <filter
            id="liquid-metal"
            x="-15%"
            y="-15%"
            width="130%"
            height="130%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="blur" />
            <feColorMatrix
              in="blur"
              type="matrix"
              values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 19 -9"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>
      <div ref={stage} className="mercury-stage" aria-hidden>
        <div className="pool west">
          <i />
          <i />
          <i />
        </div>
        <div className="pool east">
          <i />
          <i />
          <i />
        </div>
      </div>
      <header className="access-bar">
        <Brand />
        <ThemeToggle />
        <a href={profile ? "#dashboard" : "#home"}>
          <ArrowLeft />
          {profile ? "Dashboard" : "Home"}
        </a>
      </header>
      <main className="access-main">{children}</main>
      <button
        className="pause-motion"
        type="button"
        aria-label={paused ? "Play motion" : "Pause motion"}
        title={paused ? "Play motion" : "Pause motion"}
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play /> : <Pause />}
      </button>
    </div>
  );
}
export function PasswordField({
  label,
  name,
  fresh = false,
}: {
  label: string;
  name: string;
  fresh?: boolean;
}) {
  const [visible, toggle] = useState(false);
  return (
    <div className="line-field secret">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={fresh ? "new-password" : "current-password"}
        required
        minLength={fresh ? 12 : 1}
        maxLength={128}
        placeholder={fresh ? "At least 12 characters" : "Enter your password"}
      />
      <span className="field-glow" />
      <button
        type="button"
        className="reveal"
        onClick={() => toggle(!visible)}
        aria-label={visible ? "Hide " + label : "Show " + label}
      >
        {visible ? <EyeOff /> : <Eye />}
      </button>
    </div>
  );
}
export function formError(err: unknown) {
  if (err instanceof ApiError && Object.keys(err.fields).length) {
    const [key, detail] = Object.entries(err.fields)[0];
    return key === "email"
      ? "Enter a valid email address."
      : key === "password" || key === "newPassword"
        ? "Use 12–128 characters for the password."
        : key === "displayName"
          ? "Enter a name."
          : detail;
  }
  return message(err);
}
export function MercuryLogin({
  setup,
  destination,
}: {
  setup: boolean;
  destination: string;
}) {
  const { update, demoAvailable, setupAvailable, profile } = useAccount();
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  async function enter(endpoint: string, body?: unknown) {
    if (pending) return;
    setPending(endpoint);
    setError("");
    try {
      const result = await request<Session>(endpoint, "POST", body);
      update(result);
      if (destination === "signin" || destination === "setup")
        location.replace("#dashboard");
    } catch (err) {
      setError(formError(err));
    } finally {
      setPending("");
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    if (
      fields.password !== undefined &&
      setup &&
      String(fields.password).trim().length === 0
    ) {
      setError("Enter a password with at least one non-space character.");
      return;
    }
    void enter(setup ? "session/setup" : "session", fields);
  }
  return (
    <MercuryScene>
      <section className="access-panel">
        <header>
          <div className="eyebrow">
            <span />
            {setup ? "Workspace owner" : "Workspace access"}
          </div>
          <h1>
            {setup ? (
              <>
                Create
                <br />
                account.
              </>
            ) : (
              <>
                Welcome
                <br />
                back.
              </>
            )}
          </h1>
        </header>
        {setup && (
          <p className="setup-note">
            This account owns the local workspace.{" "}
            {demoAvailable
              ? "Setup keeps your candidates and turns off demo access. "
              : ""}
            Use a unique password. Email recovery is unavailable.
          </p>
        )}
        <form onSubmit={submit}>
          {setup && (
            <div className="line-field">
              <label htmlFor="displayName">Full name</label>
              <input
                id="displayName"
                name="displayName"
                maxLength={80}
                autoComplete="name"
                required
                placeholder="Your name"
              />
              <span className="field-glow" />
            </div>
          )}
          <div className="line-field">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              autoComplete="username"
              maxLength={254}
              type="email"
              placeholder="you@example.com"
              required
            />
            <span className="field-glow" />
          </div>
          <PasswordField name="password" label="Password" fresh={setup} />
          {error && (
            <p className="access-error" role="alert">
              {error}
            </p>
          )}
          <button className="mercury-submit" disabled={!!pending}>
            <span>
              {pending && pending !== "session/demo"
                ? "Please wait"
                : setup
                  ? "Create account"
                  : "Sign in"}
            </span>
            <ArrowRight />
          </button>
        </form>
        <footer className="access-links">
          {setup ? (
            <a href={profile ? "#profile" : "#signin"}>
              <ArrowLeft />
              {profile ? "Back to profile" : "Back to sign in"}
            </a>
          ) : (
            <>
              {setupAvailable ? (
                <a href="#setup">Create account</a>
              ) : (
                <a href="#home">Back to home</a>
              )}
              {demoAvailable && (
                <button
                  disabled={!!pending}
                  onClick={() => enter("session/demo")}
                >
                  {pending === "session/demo" ? "Opening…" : "Try demo"}
                  <ArrowRight />
                </button>
              )}
            </>
          )}
        </footer>
      </section>
    </MercuryScene>
  );
}
