import { useState } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "./chart";
import { chartData, app1ChartConfig } from "./app-1-utils/app-1-data";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "./card";
import { ChevronDown } from "lucide-react";
import type { Summary } from "@/lib/roster";
export default function Trends({ days }: { days: Summary["days"] }) {
  const [range, setRange] = useState(14);
  const data = chartData(days, range);
  return (
    <Card className="trends">
      <CardHeader>
        <div>
          <CardTitle>Candidate trends</CardTitle>
          <CardDescription>
            By {range === 56 ? "week" : "date"} added and current stage
          </CardDescription>
        </div>
        <label className="range">
          <select
            value={range}
            aria-label="Chart period"
            onChange={(e) => setRange(Number(e.target.value))}
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={56}>Last 8 weeks</option>
          </select>
          <ChevronDown />
        </label>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={app1ChartConfig}
          className="trend-chart aspect-auto w-full"
        >
          <AreaChart
            data={data}
            accessibilityLayer
            margin={{ left: 0, right: 20, top: 10, bottom: 0 }}
          >
            <defs>
              <linearGradient id="blueFill" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--color-added)"
                  stopOpacity={0.24}
                />
                <stop
                  offset="100%"
                  stopColor="var(--color-added)"
                  stopOpacity={0.015}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              stroke="var(--hair)"
              strokeDasharray="3 4"
            />
            <XAxis
              dataKey="label"
              tickMargin={10}
              tickLine={false}
              axisLine={false}
              minTickGap={18}
              tick={{ fontSize: 11 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              width={24}
              tick={{ fontSize: 11 }}
              domain={[0, (max: number) => Math.max(max, 2)]}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Area
              type="monotone"
              dataKey="added"
              stroke="var(--color-added)"
              strokeWidth={2.5}
              fill="url(#blueFill)"
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="advanced"
              stroke="var(--color-advanced)"
              strokeWidth={2.25}
              strokeDasharray="5 5"
              fill="none"
              isAnimationActive={false}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
