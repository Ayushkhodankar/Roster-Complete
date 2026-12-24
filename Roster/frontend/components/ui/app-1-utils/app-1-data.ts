import type { Summary } from "@/lib/roster";
import type { ChartConfig } from "../chart";

export const app1ChartConfig = {
  added: { label: "Candidates added" },
  advanced: { label: "Interview or later" },
} satisfies ChartConfig;

export function chartData(days: Summary["days"], range: number) {
  const width = range === 56 ? 7 : 1;
  const period = days.slice(-range);
  return Array.from({ length: period.length / width }, (_, i) => {
    const bucket = period.slice(i * width, (i + 1) * width);
    const label = new Date(bucket[0].date + "T12:00:00").toLocaleDateString(
      "en-US",
      { month: "short", day: "numeric" },
    );
    return {
      label,
      added: bucket.reduce((sum, d) => sum + d.added, 0),
      advanced: bucket.reduce((sum, d) => sum + d.advanced, 0),
    };
  });
}
