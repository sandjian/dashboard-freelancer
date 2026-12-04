import {
    InvoicesTableSkeleton,
    SidePanelSkeleton,
} from "@/components/dashboard/skeletons";

export default function Loading() {
    return (
        <div className="w-full space-y-6 sm:space-y-8">
            {/* Unified Hero Skeleton */}
            <div className="rounded-[22px] glass-pane p-4 sm:p-6 md:p-8 lg:p-10 space-y-6 animate-pulse">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-[var(--cb-line)]">
                    <div className="space-y-2.5">
                        <div className="h-9 w-56 bg-[var(--cb-line-2)] rounded-lg" />
                        <div className="h-4 w-80 max-w-full bg-[var(--cb-well)] rounded-full" />
                    </div>
                    <div className="h-10 w-36 bg-[var(--cb-line-2)] rounded-full" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-7 rounded-[20px] border border-[var(--cb-line)] bg-[var(--cb-well)] p-5 h-[290px]" />
                    <div className="lg:col-span-5 rounded-[20px] border border-[var(--cb-line)] bg-[var(--cb-well)] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="h-28 rounded-[18px] bg-[var(--cb-glass)]" />
                        ))}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
                <div className="xl:col-span-3">
                    <div className="rounded-[22px] glass-pane overflow-hidden">
                        <div className="flex flex-col md:flex-row justify-between gap-3 p-4 sm:p-5 border-b border-[var(--cb-line)] animate-pulse">
                            <div className="h-10 w-full md:w-64 rounded-full bg-[var(--cb-well)]" />
                            <div className="h-10 w-64 rounded-full bg-[var(--cb-well)]" />
                        </div>
                        <InvoicesTableSkeleton />
                    </div>
                </div>

                <div className="xl:col-span-1">
                    <SidePanelSkeleton />
                </div>
            </div>
        </div>
    );
}
