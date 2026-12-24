import { ReactNode, useEffect, useState, useRef } from "react";
import { request } from "@/lib/roster";
import { AccountContext, Session } from "@/lib/account";
import { MercuryLogin } from "./ui/neural-access-login";
import { AccountProfile } from "./ui/account-profile";
export { useAccount } from "@/lib/account";

const current = () => location.hash.slice(1) || "home";
export function AccountRouter({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState(current);
  const [session, setSession] = useState<Session>();
  const [failed, setFailed] = useState(false);
  const generation = useRef(0);
  const channel = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    function navigate() {
      setRoute(current());
      window.scrollTo(0, 0);
    }
    async function sync() {
      const id = ++generation.current;
      try {
        const next = await request<Session>("session");
        if (id === generation.current) {
          setSession(next);
          setFailed(false);
        }
      } catch {
        if (id === generation.current) setFailed(true);
      }
    }
    function expire() {
      setSession(undefined);
      void sync();
    }
    channel.current = new BroadcastChannel("roster-account");
    channel.current.onmessage = sync;
    window.addEventListener("hashchange", navigate);
    window.addEventListener("focus", sync);
    window.addEventListener("session-expired", expire);
    void sync();
    return () => {
      channel.current?.close();
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("focus", sync);
      window.removeEventListener("session-expired", expire);
    };
  }, []);
  function update(next: Session) {
    ++generation.current;
    setSession(next);
    channel.current?.postMessage("refresh");
  }
  const signedIn = !!session?.profile;
  const setup = route === "setup" && !!session?.setupAvailable;
  const login = setup || (!signedIn && route !== "home");
  useEffect(() => {
    if (!session) return;
    if (signedIn && (route === "signin" || (route === "setup" && !setup))) {
      location.replace("#dashboard");
    } else if (login)
      document.title = (setup ? "Set up account" : "Sign in") + " · Roster";
    else if (route === "profile") document.title = "My profile · Roster";
  }, [route, login, signedIn, setup, session]);
  if (failed)
    return (
      <main className="empty">
        Couldn’t reach Roster.
        <button onClick={() => location.reload()}>Try again</button>
      </main>
    );
  if (!session)
    return (
      <div className="empty" role="status">
        Opening Roster…
      </div>
    );
  return (
    <AccountContext.Provider value={{ ...session, update }}>
      {login ? (
        <MercuryLogin key={route} setup={setup} destination={route} />
      ) : route === "profile" && session.profile ? (
        <AccountProfile profile={session.profile} />
      ) : (
        <div key={signedIn ? "workspace" : "public"}>{children}</div>
      )}
    </AccountContext.Provider>
  );
}
