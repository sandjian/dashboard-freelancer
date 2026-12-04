import {
  OverviewKpisSkeleton,
  CashFlowChartSkeleton,
  RecentActivitySkeleton,
  OperationalFocusSkeleton,
} from "@/components/dashboard/skeletons";
import { DashboardHeroHeaderSkeleton } from "@/components/dashboard/overview/dashboard-hero-wrapper";

export default function Loading() {
  return (
    <div className="w-full space-y-6 sm:space-y-8 text-foreground">
      {/* 1. Unified Hero Banner Skeleton (Header + Top KPIs) */}
      <div className="rounded-[var(--radius)] p-4 sm:p-6 md:p-8 lg:p-10 shadow-sm border border-border bg-card relative overflow-hidden">
        <DashboardHeroHeaderSkeleton />
        <div className="pt-6 sm:pt-8">
          <OverviewKpisSkeleton />
        </div>
      </div>

      {/* 3. Main Operational Layout Skeleton */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Columna Principal (~68%) */}
        <div className="xl:col-span-8 space-y-6 sm:space-y-8">
          <CashFlowChartSkeleton />
          <RecentActivitySkeleton />
        </div>

        {/* Columna Lateral (~32%) */}
        <div className="xl:col-span-4 space-y-6">
          <OperationalFocusSkeleton />
        </div>
      </div>
    </div>
  );
}