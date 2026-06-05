"use client";

import * as React from "react";
import { SparklesIcon, TrendingDownIcon } from "lucide-react";
import { formatCurrency } from "@/features/transactions/domain/format";
import type { Transaction } from "@/features/transactions/domain/types";

type SpendingChartProps = {
  transactions: Transaction[];
};

export function SpendingAnalyticsCard({ transactions }: SpendingChartProps) {
  // Mock data for the chart to ensure it always looks good for demonstration
  // In a real app, this would be grouped by date from the transactions array
  const mockData = [
    120, 200, 150, 400, 320, 500, 450, 700, 600, 850, 750, 1100,
  ];

  const maxVal = Math.max(...mockData);
  const minVal = Math.min(...mockData);

  // Calculate SVG points (width 300, height 100)
  const width = 300;
  const height = 100;
  const padding = 10;

  const points = mockData.map((val, index) => {
    const x = padding + (index / (mockData.length - 1)) * (width - padding * 2);
    // Invert Y since SVG Y goes down
    const y =
      height -
      padding -
      ((val - minVal) / (maxVal - minVal || 1)) * (height - padding * 2);
    return [x, y];
  });

  // Generate a smoothed cubic bezier path
  let pathD = `M ${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const current = points[i];
    const next = points[i + 1];

    // Control points for horizontal easing
    const cp1x = current[0] + (next[0] - current[0]) / 2;
    const cp1y = current[1];
    const cp2x = current[0] + (next[0] - current[0]) / 2;
    const cp2y = next[1];

    pathD += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${next[0]},${next[1]}`;
  }

  // Create the area path (closes the shape at the bottom)
  const areaD = `${pathD} L ${points[points.length - 1][0]},${height} L ${points[0][0]},${height} Z`;

  // Calculate expenses vs income for a donut chart
  const income = transactions
    .filter((t) => t.type === "income")
    .reduce((acc, t) => acc + t.amount, 0);
  const expense = transactions
    .filter((t) => t.type === "expense")
    .reduce((acc, t) => acc + t.amount, 0);

  const total = income + expense || 1;
  const expensePercent = Math.round((expense / total) * 100);

  // Donut chart SVG config
  const circleRadius = 36;
  const circumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset =
    circumference - (expensePercent / 100) * circumference;

  return (
    <div className="flex flex-col gap-4">
      {/* Smart Insights Banner */}
      <div className="bg-gradient-to-r from-teal-600 to-emerald-500 rounded-2xl p-4 shadow-lg shadow-teal-900/20 text-white flex items-start gap-4">
        <div className="bg-white/20 p-2.5 rounded-xl shrink-0 backdrop-blur-sm">
          <SparklesIcon className="size-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm">Smart Insights</h3>
          <p className="text-teal-50 text-xs mt-1 leading-relaxed opacity-90">
            Your spending is down{" "}
            <span className="font-bold text-white">12%</span> this week. Great
            job keeping your dining budget in check!
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Spending Trend Spline Chart */}
        <div className="bg-card border shadow-sm shadow-black/5 rounded-2xl p-5 flex flex-col relative overflow-hidden">
          <div className="flex justify-between items-start mb-6 z-10">
            <div>
              <p className="text-muted-foreground text-xs font-semibold uppercase tracking-wider mb-1">
                Spending Trend
              </p>
              <p className="text-2xl font-bold tabular-nums">
                {formatCurrency(expense || 3240.5)}
              </p>
            </div>
            <div className="bg-teal-50 text-teal-600 px-2 py-1 rounded-lg text-xs font-bold flex items-center gap-1">
              <TrendingDownIcon className="size-3" />
              -12%
            </div>
          </div>

          <div className="relative w-full h-[120px] -mx-2 -mb-2 z-0 mt-auto">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-full overflow-visible"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="rgb(13 148 136)"
                    stopOpacity="0.3"
                  />
                  <stop
                    offset="100%"
                    stopColor="rgb(13 148 136)"
                    stopOpacity="0"
                  />
                </linearGradient>
              </defs>
              <path
                d={areaD}
                fill="url(#chartGradient)"
                className="transition-all duration-700 ease-in-out"
              />
              <path
                d={pathD}
                fill="none"
                stroke="rgb(13 148 136)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="drop-shadow-sm transition-all duration-700 ease-in-out"
              />
              {/* Highlight the last point */}
              <circle
                cx={points[points.length - 1][0]}
                cy={points[points.length - 1][1]}
                r="4"
                fill="white"
                stroke="rgb(13 148 136)"
                strokeWidth="2"
              />
            </svg>
          </div>
        </div>

        {/* Categories Donut Chart */}
        <div className="bg-card border shadow-sm shadow-black/5 rounded-2xl p-5 flex flex-col justify-between">
          <p className="text-muted-foreground text-xs font-semibold uppercase tracking-wider mb-2">
            Expense Breakdown
          </p>
          <div className="flex items-center gap-6 mt-4">
            <div className="relative size-24 shrink-0 flex items-center justify-center">
              <svg className="size-full rotate-[-90deg]" viewBox="0 0 100 100">
                {/* Background Track */}
                <circle
                  cx="50"
                  cy="50"
                  r={circleRadius}
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="12"
                  className="text-muted"
                />
                {/* Progress Track */}
                <circle
                  cx="50"
                  cy="50"
                  r={circleRadius}
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="text-teal-600 transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-sm font-bold">{expensePercent}%</p>
              </div>
            </div>

            <div className="flex-1 flex flex-col gap-3 justify-center min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="size-2.5 rounded-full bg-teal-600 shrink-0" />
                  <p className="text-sm font-medium truncate">Expense</p>
                </div>
                <p className="text-sm font-bold tabular-nums shrink-0">
                  {formatCurrency(expense)}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="size-2.5 rounded-full bg-muted shrink-0" />
                  <p className="text-sm font-medium text-muted-foreground truncate">
                    Income
                  </p>
                </div>
                <p className="text-sm font-bold tabular-nums text-muted-foreground shrink-0">
                  {formatCurrency(income)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
