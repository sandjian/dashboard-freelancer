import { cn } from "@/lib/utils";

export function TranslucentImpactCardSkeleton({ className }: { className?: string }) {
    return (
        <div
            className={cn(
                "relative overflow-hidden rounded-[22px] p-5 sm:p-6 glass-pane animate-pulse",
                className
            )}
        >
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="rounded-xl bg-[var(--cb-well)] h-9 w-9 shrink-0" />
                    <div className="h-3.5 w-28 rounded-full bg-[var(--cb-well)]" />
                </div>
                <div className="h-5 w-16 rounded-full bg-[var(--cb-well)]" />
            </div>

            <div className="mt-4 space-y-3">
                <div className="h-8 w-36 rounded-lg bg-[var(--cb-line-2)]" />
                <div className="pt-2.5 border-t border-dashed border-[var(--cb-line)]">
                    <div className="h-3 w-44 rounded-full bg-[var(--cb-well)]" />
                </div>
            </div>
        </div>
    );
}

export function TranslucentImpactCardsGridSkeleton({ count = 4 }: { count?: number }) {
    return (
        <div
            className={cn(
                "grid grid-cols-1 gap-4 sm:gap-5",
                count === 2 && "lg:grid-cols-2",
                count === 3 && "lg:grid-cols-3",
                count === 4 && "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            )}
        >
            {Array.from({ length: count }).map((_, i) => (
                <TranslucentImpactCardSkeleton key={i} />
            ))}
        </div>
    );
}

export function HeroBannerSkeleton({
    kpiCount = 3,
    showControls = true,
    showStrategy = false,
}: {
    kpiCount?: 2 | 3 | 4;
    showControls?: boolean;
    showStrategy?: boolean;
}) {
    return (
        <div className="rounded-[22px] p-4 sm:p-6 md:p-8 lg:p-10 glass-pane animate-pulse">
            <div className="flex flex-col xl:flex-row gap-6 items-start xl:items-center justify-between pb-6 border-b border-[var(--cb-line)]">
                <div className="space-y-2.5 w-full xl:w-auto">
                    <div className="h-6 w-36 rounded-full bg-[var(--cb-well)]" />
                    <div className="h-9 w-56 rounded-lg bg-[var(--cb-line-2)]" />
                    <div className="h-4 w-80 max-w-full rounded-full bg-[var(--cb-well)]" />
                </div>
                {showControls && (
                    <div className="flex items-center gap-3 w-full xl:w-auto">
                        <div className="h-10 w-44 rounded-full bg-[var(--cb-well)]" />
                        <div className="h-10 w-36 rounded-full bg-[var(--cb-line-2)]" />
                    </div>
                )}
            </div>

            {showStrategy && (
                <div className="mt-6 h-16 rounded-2xl bg-[var(--cb-well)]" />
            )}

            <div className="pt-6 sm:pt-8">
                <TranslucentImpactCardsGridSkeleton count={kpiCount} />
            </div>
        </div>
    );
}

export function SidePanelSkeleton() {
    return (
        <div className="space-y-6 animate-pulse">
            <div className="rounded-[22px] glass-pane p-5 space-y-3">
                <div className="h-4 w-28 rounded-full bg-[var(--cb-line-2)]" />
                <div className="h-16 w-full rounded-2xl bg-[var(--cb-well)]" />
            </div>
            <div className="rounded-[22px] glass-pane p-5 space-y-4">
                <div className="h-4 w-36 rounded-full bg-[var(--cb-line-2)]" />
                <div className="h-44 w-full rounded-2xl bg-[var(--cb-well)]" />
            </div>
            <div className="rounded-[22px] glass-pane p-5 space-y-3">
                <div className="h-4 w-32 rounded-full bg-[var(--cb-line-2)]" />
                {[0, 1, 2].map((i) => (
                    <div key={i} className="h-14 w-full rounded-xl bg-[var(--cb-well)]" />
                ))}
            </div>
        </div>
    );
}
