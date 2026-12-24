import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  Pause,
  Play,
  Search,
  Star,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { Brand } from "./shared";
import { useAccount } from "@/lib/account";
import { Metal } from "./metal";
import { ThemeToggle } from "./theme-toggle";
import "../landing.css";

const steps = [
  [
    "Find a match",
    "Search by skill or role, then narrow the list by location and years of experience.",
  ],
  [
    "Build a shortlist",
    "Star promising candidates and save interview notes on their profiles.",
  ],
  [
    "Move to an offer",
    "Update each person’s stage as interviews finish. See who’s still waiting and who has an offer.",
  ],
];
const features = [
  [
    "Candidate directory",
    "Keep contact details, experience, skills and notes together. Switch between a table for comparison and a grid for browsing.",
  ],
  [
    "Hiring trends",
    "Compare new applications with candidates who reached interview or later. Explore the last 7 days, 14 days or 8 weeks.",
  ],
  [
    "Recent activity",
    "Open the most recently updated candidates to see what changed. Notifications highlight new activity since your last check.",
  ],
  [
    "CSV exports",
    "Download all matching profiles across pages, including their notes. Filter by role or stage first to share only the list you need.",
  ],
  [
    "Local storage",
    "Roster saves your work in a database on this computer. Create a local owner account to turn off demo access and require a password.",
  ],
];

function Example({ step }: { step: number }) {
  return (
    <div className="demo-art" aria-hidden>
      <div className="orbit" />
      <div className="orbit inner-orbit" />
      <div className="demo-content" key={step}>
        {step === 0 && (
          <div className="example-search">
            <Search />
            <strong>Java developer</strong>
          </div>
        )}
        <div className="example-person">
          <div className="monogram">AS</div>
          <div>
            <strong>Aarav Sharma</strong>
            <small>Backend developer</small>
          </div>
          {step === 0 ? <Check /> : <Star className="gold" />}
        </div>
        {step === 0 ? (
          <div className="example-tags">
            <span>Java</span>
            <span>Bengaluru</span>
            <span>4+ years</span>
          </div>
        ) : step === 1 ? (
          <div className="example-note">
            <small>Interview notes</small>Clear API design. Walked through the
            trade-offs in the caching approach.
          </div>
        ) : (
          <div className="example-stages">
            {["Applied", "Interview", "Offer"].map((s) => (
              <span key={s}>
                <Check />
                {s}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
function Walkthrough({ paused }: { paused: boolean }) {
  const [step, setStep] = useState(0);
  const [manual, setManual] = useState(false);
  const host = useRef<HTMLElement>(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { threshold: 0.25 },
    );
    watch.observe(host.current!);
    return () => watch.disconnect();
  }, []);
  const auto = active && !paused && !manual;
  useEffect(() => {
    if (!auto) return;
    const timer = window.setTimeout(
      () => setStep((step + 1) % steps.length),
      6500,
    );
    return () => clearTimeout(timer);
  }, [auto, step]);
  return (
    <section className="tour story-block" id="workflow" ref={host}>
      <div>
        <span className="overline">How it works</span>
        <h2>Follow a candidate.</h2>
        <div className="tour-steps">
          {steps.map(([title, text], i) => (
            <button
              type="button"
              key={title}
              onClick={() => {
                setStep(i);
                setManual(true);
              }}
              aria-pressed={i === step}
            >
              <span>0{i + 1}</span>
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
              {i === step && <i className={auto ? "timer" : ""} />}
            </button>
          ))}
        </div>
        {manual && !paused && (
          <button className="resume" onClick={() => setManual(false)}>
            <Play />
            Resume tour
          </button>
        )}
      </div>
      <Example step={step} />
    </section>
  );
}

export function Landing() {
  const { profile, setupAvailable } = useAccount();
  const [paused, setPaused] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [feature, setFeature] = useState(0);
  const [section, setSection] = useState("home");
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const watch = new IntersectionObserver(
      (entries) =>
        entries.forEach((item) => {
          if (item.isIntersecting) {
            item.target.classList.add("revealed");
            watch.unobserve(item.target);
          }
        }),
      { threshold: 0.08 },
    );
    const sections = root.current!.querySelectorAll("section[id]");
    sections.forEach((el) => watch.observe(el));
    const update = () => {
      let active = "home";
      sections.forEach((el) => {
        if (el.getBoundingClientRect().top < innerHeight * 0.42) active = el.id;
      });
      setSection(active);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      watch.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, []);
  function scroll(id: string) {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: paused ? "instant" : "smooth" });
  }
  const start = profile ? "#dashboard" : setupAvailable ? "#setup" : "#signin";
  const label = profile
    ? "Open dashboard"
    : setupAvailable
      ? "Get started"
      : "Open workspace";
  return (
    <div ref={root} className={"launch" + (paused ? " still" : "")}>
      <header className="launch-head">
        <div className="launch-width">
          <Brand />
          <nav aria-label="Page sections">
            {[
              ["home", "Overview"],
              ["workflow", "How it works"],
              ["features", "Features"],
            ].map(([id, name]) => (
              <button
                key={id}
                onClick={() => scroll(id)}
                aria-current={section === id ? "location" : undefined}
              >
                {name}
              </button>
            ))}
          </nav>
          <ThemeToggle />
          <a className="entry" href={profile ? "#profile" : "#signin"}>
            {profile ? "My profile" : "Sign in"} <ArrowUpRight />
          </a>
        </div>
      </header>
      <main className="launch-width">
        <section className="opening" id="home">
          <div className="opening-text">
            <div className="overline">
              <i />
              Candidate management
            </div>
            <h1>
              <span>Hiring in</span> <span>motion.</span>
            </h1>
            <p>
              Find the right candidates, keep interview notes together and track
              every application through to an offer.
            </p>
            <div className="hero-actions">
              <a className="launch-cta" href={start}>
                {label}
                <ArrowRight />
              </a>
              <button onClick={() => scroll("workflow")}>
                See how it works <ArrowDown />
              </button>
            </div>
          </div>
          <Metal paused={paused} />
          <button className="explore" onClick={() => scroll("workflow")}>
            <i />
            Scroll to explore
          </button>
        </section>
        <Walkthrough paused={paused} />
        <section className="capabilities story-block" id="features">
          <div>
            <span className="overline">Features</span>
            <h2>
              What you can
              <br />
              do with Roster.
            </h2>
            <a href="#candidates" className="text-link">
              Explore the directory <ArrowUpRight />
            </a>
          </div>
          <div className="feature-list">
            {features.map(([title, text], i) => (
              <div key={title} className={feature === i ? "disclosed" : ""}>
                <button
                  aria-controls={"answer-" + i}
                  aria-expanded={feature === i}
                  onClick={() => setFeature(i === feature ? -1 : i)}
                >
                  {title}
                  <ChevronDown />
                </button>
                <div
                  className="answer"
                  id={"answer-" + i}
                  aria-hidden={feature !== i}
                >
                  <p>{text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="finale story-block">
          <div className="pool">
            <i />
            <i />
            <i />
          </div>
          <h2>Start your shortlist.</h2>
          <a className="launch-cta" href={start}>
            {label}
            <ArrowRight />
          </a>
        </section>
      </main>
      <footer className="launch-width">
        <Brand />
        <button onClick={() => scroll("home")}>
          Back to top <ArrowUp />
        </button>
      </footer>
      <button
        className="pause-motion"
        aria-label={paused ? "Play motion" : "Pause motion"}
        title={paused ? "Play motion" : "Pause motion"}
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play /> : <Pause />}
      </button>
    </div>
  );
}
