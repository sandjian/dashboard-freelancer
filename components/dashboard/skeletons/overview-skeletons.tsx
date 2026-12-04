export function OverviewKpisSkeleton() {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pulse">
            <div className="lg:col-span-5 rounded-[20px] border border-[var(--cb-line)] bg-[var(--cb-well)] p-5 space-y-5">
                <div className="space-y-3">
                    <div className="flex justify-between">
                        <div className="h-3.5 w-20 bg-[var(--cb-line-2)] rounded-full" />
                        <div className="h-5 w-20 bg-[var(--cb-line)] rounded-full" />
                    </div>
                    <div className="h-9 w-48 bg-[var(--cb-line-2)] rounded-lg" />
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                        <div className="h-10 bg-[var(--cb-line-2)] rounded-full" />
                        <div className="h-10 bg-[var(--cb-line)] rounded-full" />
                    </div>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[var(--cb-line)]">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="h-16 rounded-2xl bg-[var(--cb-glass)]" />
                    ))}
                </div>
            </div>

            <div className="lg:col-span-7 rounded-[20px] border border-[var(--cb-line)] bg-[var(--cb-well)] p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 h-full">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="h-32 rounded-[18px] bg-[var(--cb-glass)] p-4 flex flex-col justify-between">
                            <div className="h-3.5 w-24 bg-[var(--cb-line-2)] rounded-full" />
                            <div className="h-7 w-32 bg-[var(--cb-line-2)] rounded-lg" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export function CashFlowChartSkeleton() {
    return (
        <div className="rounded-[22px] glass-pane p-5 sm:p-6 space-y-6 animate-pulse">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--cb-line)]">
                <div className="space-y-2">
                    <div className="h-5 w-44 bg-[var(--cb-line-2)] rounded-full" />
                    <div className="h-3.5 w-64 bg-[var(--cb-well)] rounded-full" />
                </div>
                <div className="h-8 w-44 bg-[var(--cb-well)] rounded-full" />
            </div>

            <div className="h-[280px] sm:h-[340px] w-full flex items-end justify-between gap-3 pt-6 pb-2 px-2">
                {Array.from({ length: 12 }).map((_, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                        <div
                            className="w-full max-w-[26px] bg-[var(--cb-well)] rounded-full"
                            style={{ height: `${24 + ((i * 19) % 62)}%` }}
                        />
                        <div className="h-3 w-6 bg-[var(--cb-well)] rounded-full" />
                    </div>
                ))}
            </div>
        </div>
    );
}

export function RecentActivitySkeleton() {
    return (
        <div className="rounded-[22px] glass-pane p-5 sm:p-6 space-y-4 animate-pulse">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--cb-line)]">
                <div className="h-5 w-48 bg-[var(--cb-line-2)] rounded-full" />
                <div className="h-4 w-24 bg-[var(--cb-well)] rounded-full" />
            </div>
            <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-2xl bg-[var(--cb-well)]">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-[var(--cb-line-2)]" />
                            <div className="space-y-1.5">
                                <div className="h-3.5 w-36 bg-[var(--cb-line-2)] rounded-full" />
                                <div className="h-3 w-24 bg-[var(--cb-line)] rounded-full" />
                            </div>
                        </div>
                        <div className="h-4 w-20 bg-[var(--cb-line-2)] rounded-full" />
                    </div>
                ))}
            </div>
        </div>
    );
}

export function OperationalFocusSkeleton() {
    return (
        <div className="space-y-6 animate-pulse">
            <div className="rounded-[22px] glass-pane p-5 space-y-4">
                <div className="flex items-center justify-between">
                    <div className="h-4 w-44 bg-[var(--cb-line-2)] rounded-full" />
                    <div className="h-5 w-11 bg-[var(--cb-well)] rounded-full" />
                </div>
                <div className="h-3 w-full bg-[var(--cb-well)] rounded-full" />
                <div className="flex items-center justify-between">
                    <div className="h-3 w-24 bg-[var(--cb-line)] rounded-full" />
                    <div className="h-3 w-20 bg-[var(--cb-line)] rounded-full" />
                </div>
            </div>

            <div className="rounded-[22px] glass-pane p-5 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-[var(--cb-line)]">
                    <div className="h-4 w-36 bg-[var(--cb-line-2)] rounded-full" />
                    <div className="h-4 w-14 bg-[var(--cb-well)] rounded-full" />
                </div>
                <div className="space-y-2.5">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="p-3 rounded-2xl bg-[var(--cb-well)] space-y-2">
                            <div className="flex items-center justify-between">
                                <div className="h-3.5 w-3/5 bg-[var(--cb-line-2)] rounded-full" />
                                <div className="h-3 w-10 bg-[var(--cb-line)] rounded-full" />
                            </div>
                            <div className="h-2.5 w-2/5 bg-[var(--cb-line)] rounded-full" />
                        </div>
                    ))}
                </div>
            </div>

            <div className="rounded-[22px] glass-pane p-5 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-[var(--cb-line)]">
                    <div className="h-4 w-40 bg-[var(--cb-line-2)] rounded-full" />
                    <div className="h-4 w-14 bg-[var(--cb-well)] rounded-full" />
                </div>
                <div className="space-y-2.5">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="p-3 rounded-2xl bg-[var(--cb-well)] flex items-center justify-between">
                            <div className="space-y-1.5">
                                <div className="h-3.5 w-28 bg-[var(--cb-line-2)] rounded-full" />
                                <div className="h-2.5 w-20 bg-[var(--cb-line)] rounded-full" />
                            </div>
                            <div className="h-4 w-16 bg-[var(--cb-line-2)] rounded-full" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
