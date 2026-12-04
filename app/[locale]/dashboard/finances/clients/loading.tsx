import { InvoicesTableSkeleton } from "@/components/dashboard/skeletons";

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
                    <div className="h-10 w-36 bg-[var(--cb-line-2)] rounded-full" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-6 rounded-[20px] border border-[var(--cb-line)] bg-[var(--cb-well)] p-5 h-[260px] flex items-center justify-around gap-4">
                        <div className="h-36 w-36 rounded-full border-[18px] border-[var(--cb-glass)]" />
                        <div className="space-y-3 flex-1 max-w-[180px]">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="h-3.5 rounded-full bg-[var(--cb-glass)]" />
                            ))}
                        </div>
                    </div>
                    <div className="lg:col-span-6 rounded-[20px] border border-[var(--cb-line)] bg-[var(--cb-well)] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="h-28 rounded-[18px] bg-[var(--cb-glass)]" />
                        ))}
                    </div>
                </div>
            </div>

            {/* Client Directory Table Mirror */}
            <div className="space-y-4 pt-2">
                <div className="pb-2 border-b border-[var(--cb-line)] space-y-1.5 animate-pulse">
                    <div className="h-5 w-44 rounded-full bg-[var(--cb-line-2)]" />
                    <div className="h-3 w-64 rounded-full bg-[var(--cb-well)]" />
                </div>
                <div className="rounded-[22px] glass-pane overflow-hidden">
                    <InvoicesTableSkeleton />
                </div>
            </div>
        </div>
    );
}
