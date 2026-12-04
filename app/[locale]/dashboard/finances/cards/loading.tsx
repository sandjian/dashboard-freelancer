import {
    HeroBannerSkeleton,
    RealCardsGridSkeleton,
    SidePanelSkeleton,
} from "@/components/dashboard/skeletons";

export default function Loading() {
    return (
        <div className="w-full max-w-[1600px] mx-auto space-y-6 sm:space-y-8 min-h-screen">
            <HeroBannerSkeleton kpiCount={3} showStrategy />

            <div className="grid grid-cols-1 xl:grid-cols-7 gap-8">
                <div className="xl:col-span-5 space-y-6">
                    <div className="flex items-center justify-between pb-2 border-b border-[var(--cb-line)] animate-pulse">
                        <div className="space-y-1.5">
                            <div className="h-5 w-36 rounded-full bg-[var(--cb-line-2)]" />
                            <div className="h-3 w-64 rounded-full bg-[var(--cb-well)]" />
                        </div>
                        <div className="h-4 w-16 rounded-full bg-[var(--cb-well)]" />
                    </div>
                    <RealCardsGridSkeleton />
                </div>

                <div className="xl:col-span-2">
                    <SidePanelSkeleton />
                </div>
            </div>
        </div>
    );
}
