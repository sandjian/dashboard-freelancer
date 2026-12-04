export default function Loading() {
    return (
        <div className="w-full space-y-6 sm:space-y-8">
            {/* Unified Hero Skeleton */}
            <div className="rounded-[22px] glass-pane p-4 sm:p-6 md:p-8 lg:p-10 space-y-6 animate-pulse">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-[var(--cb-line)]">
                    <div className="space-y-2.5">
                        <div className="h-9 w-48 bg-[var(--cb-line-2)] rounded-lg" />
                        <div className="h-4 w-80 max-w-full bg-[var(--cb-well)] rounded-full" />
                    </div>
                    <div className="flex items-center gap-2.5">
                        <div className="h-10 w-36 bg-[var(--cb-line-2)] rounded-full" />
                        <div className="h-10 w-36 bg-[var(--cb-well)] rounded-full" />
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-5 rounded-[20px] border border-[var(--cb-line)] bg-[var(--cb-well)] p-5 h-[260px]" />
                    <div className="lg:col-span-7 rounded-[20px] border border-[var(--cb-line)] bg-[var(--cb-well)] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="h-28 rounded-[18px] bg-[var(--cb-glass)]" />
                        ))}
                    </div>
                </div>
            </div>

            {/* Registered Wallets Grid Mirror */}
            <div className="space-y-4 animate-pulse">
                <div className="flex items-center justify-between pb-2 border-b border-[var(--cb-line)]">
                    <div className="space-y-1.5">
                        <div className="h-5 w-44 rounded-full bg-[var(--cb-line-2)]" />
                        <div className="h-3 w-72 rounded-full bg-[var(--cb-well)]" />
                    </div>
                    <div className="h-4 w-20 rounded-full bg-[var(--cb-well)]" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                    {[0, 1, 2].map((i) => (
                        <div key={i} className="rounded-[22px] glass-pane p-5 sm:p-6 space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-xl bg-[var(--cb-well)]" />
                                    <div className="space-y-1.5">
                                        <div className="h-4 w-32 rounded-full bg-[var(--cb-line-2)]" />
                                        <div className="h-3 w-20 rounded-full bg-[var(--cb-well)]" />
                                    </div>
                                </div>
                                <div className="h-8 w-8 rounded-full bg-[var(--cb-well)]" />
                            </div>
                            <div className="h-20 w-full rounded-2xl bg-[var(--cb-well)]" />
                            <div className="pt-3 border-t border-[var(--cb-line)] flex justify-between">
                                <div className="h-3 w-28 rounded-full bg-[var(--cb-well)]" />
                                <div className="h-3 w-20 rounded-full bg-[var(--cb-well)]" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
