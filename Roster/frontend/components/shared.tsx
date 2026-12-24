import { Star } from "lucide-react";
import { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Candidate,
  Stage,
  stageName,
  message,
  toggle,
  useRoster,
} from "@/lib/roster";

export function Brand() {
  return (
    <a
      href="#home"
      onClick={() => window.scrollTo(0, 0)}
      className="brand"
      aria-label="Roster home"
    >
      <img src="/mark.svg" alt="" width="28" height="28" />
      <span>Roster</span>
    </a>
  );
}
export function Person({ person }: { person: { name: string; id: number } }) {
  const words = person.name.split(/\s+/);
  const initials = words.map((s) => Array.from(s)[0]).filter(Boolean);
  return (
    <Avatar className={"person tone" + (person.id % 6)} aria-hidden>
      <AvatarFallback>
        {(initials[0] || "").toUpperCase()}
        {initials.length > 1 ? initials.at(-1)?.toUpperCase() : ""}
      </AvatarFallback>
    </Avatar>
  );
}
export function Status({ stage }: { stage: Stage }) {
  return (
    <Badge variant="secondary" className={"status " + stage}>
      <i />
      {stageName(stage)}
    </Badge>
  );
}
export function StarButton({ candidate: c }: { candidate: Candidate }) {
  const { refresh, toast } = useRoster();
  const [pending, set] = useState(false);
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-pressed={c.starred}
      aria-label={(c.starred ? "Unstar " : "Star ") + c.name}
      className="star"
      disabled={pending}
      onClick={async (e) => {
        e.stopPropagation();
        set(true);
        try {
          await toggle(c);
          toast(c.starred ? "Removed from Starred" : "Added to Starred");
        } catch (err) {
          toast(message(err));
        } finally {
          set(false);
          refresh();
        }
      }}
    >
      <Star fill={c.starred ? "currentColor" : "none"} />
    </Button>
  );
}
export function Failure({ error }: { error: string }) {
  const { refresh } = useRoster();
  return (
    <div className="empty" role="alert">
      <p>{error}</p>
      <Button variant="outline" onClick={refresh}>
        Try again
      </Button>
    </div>
  );
}
