"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { PieChart as PieChartIcon } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { ClientsPortfolioMetrics } from "@/lib/data";
import { useLocale, useTranslations } from "next-intl";

const MONO_SHADES = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

interface ClientsPortfolioChartsProps {
  metrics: ClientsPortfolioMetrics;
}

export function ClientsPortfolioCharts({ metrics }: ClientsPortfolioChartsProps) {
  const t = useTranslations("Clients");
  const locale = useLocale();
  const isEs = locale === "es";
  const { topClientsByRevenue } = metrics;

  const chartData = topClientsByRevenue.map((c, idx) => ({
    id: c.id,
    name: c.name,
    brand: c.brand,
    value: Number(c.totalRevenue || 0),
    color: MONO_SHADES[idx % MONO_SHADES.length],
  }));

  const totalTopRevenue = chartData.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="rounded-[20px] border border-border bg-[var(--cb-glass-2)]/70 p-4 sm:p-5 flex flex-col justify-between gap-4 h-full">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-secondary/40 dark:bg-foreground/90 text-secondary-foreground dark:text-background">
            <PieChartIcon className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs sm:text-sm font-semibold text-foreground tracking-tight">
              {t("topClientsByRevenue")}
            </h2>
            <p className="text-[11px] text-muted-foreground">
              {t("salesVolumeAccumulated")}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono text-muted-foreground">
          {t("top5Clients")}
        </span>
      </div>

      {chartData.length === 0 ? (
        <div className="h-[200px] flex items-center justify-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl bg-muted/20">
          {t("noRevenueInClients")}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          {/* Donut Chart */}
          <div className="sm:col-span-6 h-[190px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                  cornerRadius={4}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload;
                      const pct =
                        totalTopRevenue > 0
                          ? Math.round((item.value / totalTopRevenue) * 100)
                          : 0;
                      return (
                        <div className="rounded-xl border border-border bg-popover/95 p-3 shadow-xl backdrop-blur-md">
                          <div className="text-xs font-semibold text-foreground mb-0.5 flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-full inline-block"
                              style={{ backgroundColor: item.color }}
                            />
                            <span>{item.name}</span>
                          </div>
                          <div className="text-sm font-semibold font-mono text-foreground">
                            {formatCurrency(item.value)}{" "}
                            <span className="text-[11px] font-normal text-muted-foreground">
                              ({pct}%)
                            </span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                {isEs ? "Top 5" : "Top 5"}
              </span>
              <span className="text-sm font-semibold font-mono text-foreground truncate max-w-[100px]">
                {formatCurrency(totalTopRevenue)}
              </span>
            </div>
          </div>

          {/* Compact Legend */}
          <div className="sm:col-span-6 space-y-2">
            {chartData.map((item) => {
              const pct =
                totalTopRevenue > 0
                  ? Math.round((item.value / totalTopRevenue) * 100)
                  : 0;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="font-medium text-foreground truncate">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 font-mono text-[11px]">
                    <span className="font-semibold text-foreground">
                      {formatCurrency(item.value)}
                    </span>
                    <span className="text-muted-foreground w-8 text-right">
                      {pct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
