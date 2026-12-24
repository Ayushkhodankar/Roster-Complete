import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

const key = "roster.theme";

function applyTheme(light: boolean) {
  document.documentElement.dataset.theme = light ? "light" : "dark";
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );
  if (meta) meta.content = light ? "#f7f8fb" : "#060607";
}

export function ThemeToggle() {
  const [light, setLight] = useState(
    () => document.documentElement.dataset.theme === "light",
  );

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== key && event.key !== null) return;
      const next = event.newValue === "light";
      applyTheme(next);
      setLight(next);
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function toggle() {
    applyTheme(!light);
    setLight(!light);
    try {
      localStorage.setItem(key, light ? "dark" : "light");
    } catch {
      // Keep the in-memory selection when persistent storage is unavailable.
    }
  }

  const label = light ? "Switch to dark mode" : "Switch to light mode";
  const Icon = light ? Moon : Sun;
  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
    >
      <Icon key={label} aria-hidden />
    </button>
  );
}
