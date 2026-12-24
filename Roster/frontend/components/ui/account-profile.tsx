import { FormEvent, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ChevronRight,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  Pencil,
} from "lucide-react";
import { Profile, Session, useAccount } from "@/lib/account";
import { request } from "@/lib/roster";
import { formError, MercuryScene, PasswordField } from "./neural-access-login";
import { Avatar, AvatarImage, AvatarFallback } from "./avatar";

const choices = ["photo", "silver", "blue", "green", "violet"];
export function AccountAvatar({ profile }: { profile: Profile | null }) {
  const initials =
    profile?.displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => Array.from(part)[0])
      .join("")
      .toUpperCase() || "R";
  const theme = profile?.avatar || "photo";
  return (
    <Avatar className={"account-avatar " + theme} aria-hidden>
      {theme === "photo" && <AvatarImage src="/profile.webp" alt="" />}
      <AvatarFallback>{initials}</AvatarFallback>
    </Avatar>
  );
}

export function AccountProfile({ profile: p }: { profile: Profile }) {
  const { setupAvailable, update } = useAccount();
  const [mode, setMode] = useState<"profile" | "edit" | "password">("profile");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [avatar, setAvatar] = useState(p.avatar);
  const [version, setVersion] = useState(p.version);
  function change(view: typeof mode) {
    setMode(view);
    setStatus("");
    setError("");
    setAvatar(p.avatar);
    setVersion(p.version);
    window.scrollTo(0, 0);
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const password = mode === "password";
    setBusy(true);
    setError("");
    try {
      const updated = await request<Session>(
        password ? "profile/password" : "profile",
        "PUT",
        password ? fields : { ...fields, avatar, version },
      );
      update(updated);
      change("profile");
      setStatus(
        password
          ? "Password changed. Other sessions have been signed out."
          : "Profile saved",
      );
    } catch (e) {
      setError(formError(e));
    } finally {
      setBusy(false);
    }
  }
  async function signOut() {
    setBusy(true);
    try {
      const next = await request<Session>("session", "DELETE");
      update(next);
      location.replace("#signin");
    } catch (e) {
      setError(formError(e));
      setBusy(false);
    }
  }
  const fields = [
    ["displayName", "Name", 80],
    ["jobTitle", "Job title", 80],
    ["company", "Company", 100],
    ["location", "Location", 100],
  ] as const;
  return (
    <MercuryScene profile>
      <section className="account-panel">
        <div className="eyebrow">
          <span />
          {setupAvailable ? "Demo workspace" : "Workspace owner"}
        </div>
        <div className="account-heading">
          <h1>
            {mode === "profile"
              ? "My profile"
              : mode === "password"
                ? "Change password"
                : "Edit profile"}
          </h1>
          {mode === "profile" && (
            <button className="ghost-edit" onClick={() => change("edit")}>
              <Pencil />
              Edit profile
            </button>
          )}
        </div>
        {mode === "profile" ? (
          <>
            <div className="account-card">
              <div className="identity-block">
                <AccountAvatar profile={p} />
                <div>
                  <h2>{p.displayName}</h2>
                  <p>{p.jobTitle || "Workspace owner"}</p>
                </div>
              </div>
              {p.bio && <p className="account-bio">{p.bio}</p>}
              <dl>
                <div>
                  <dt>
                    <Mail />
                    Email
                  </dt>
                  <dd>{p.email}</dd>
                </div>
                <div>
                  <dt>
                    <Building2 />
                    Company
                  </dt>
                  <dd>{p.company || "—"}</dd>
                </div>
                <div>
                  <dt>
                    <MapPin />
                    Location
                  </dt>
                  <dd>{p.location || "—"}</dd>
                </div>
              </dl>
            </div>
            {status && (
              <div className="profile-success" role="status">
                <Check />
                {status}
              </div>
            )}
            {error && (
              <p className="access-error" role="alert">
                {error}
              </p>
            )}
            <footer className="account-actions">
              {setupAvailable ? (
                <a href="#setup">
                  <KeyRound />
                  Set up account
                  <ChevronRight />
                </a>
              ) : (
                <button onClick={() => change("password")}>
                  <KeyRound />
                  Change password
                  <ChevronRight />
                </button>
              )}
              <button disabled={busy} onClick={signOut}>
                <LogOut />
                Sign out
              </button>
            </footer>
          </>
        ) : (
          <form onSubmit={save} className="account-form">
            {mode === "edit" ? (
              <>
                <fieldset>
                  <legend>Profile image</legend>
                  <div className="avatar-choices">
                    {choices.map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => setAvatar(choice)}
                        aria-label={
                          choice === "photo"
                            ? "Sample portrait"
                            : choice + " initials"
                        }
                        aria-pressed={choice === avatar}
                      >
                        <AccountAvatar profile={{ ...p, avatar: choice }} />
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="account-grid">
                  {fields.map(([key, label, length]) => (
                    <div className="line-field" key={key}>
                      <label htmlFor={key}>{label}</label>
                      <input
                        id={key}
                        name={key}
                        defaultValue={p[key]}
                        maxLength={length}
                        required={key === "displayName"}
                      />
                      <span className="field-glow" />
                    </div>
                  ))}
                </div>
                <div className="line-field">
                  <label htmlFor="bio">About me</label>
                  <textarea
                    rows={2}
                    name="bio"
                    id="bio"
                    maxLength={300}
                    defaultValue={p.bio}
                  />
                  <span className="field-glow" />
                </div>
              </>
            ) : (
              <>
                <PasswordField
                  name="currentPassword"
                  label="Current password"
                />
                <PasswordField name="newPassword" label="New password" fresh />
              </>
            )}
            {error && (
              <p role="alert" className="access-error">
                {error}
              </p>
            )}
            <footer>
              <button
                type="button"
                disabled={busy}
                onClick={() => change("profile")}
              >
                <ArrowLeft />
                Cancel
              </button>
              <button className="mercury-submit" type="submit" disabled={busy}>
                {busy
                  ? "Saving…"
                  : mode === "edit"
                    ? "Save changes"
                    : "Update password"}
                <ArrowRight />
              </button>
            </footer>
          </form>
        )}
      </section>
    </MercuryScene>
  );
}
