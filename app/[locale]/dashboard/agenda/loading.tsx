import { CalendarViewSkeleton } from "@/components/dashboard/skeletons";

export default function Loading() {
    return (
        <div className="w-full space-y-6 sm:space-y-8">
            <div className="h-8 w-44 bg-[var(--cb-line-2)] rounded-lg animate-pulse" />
            <CalendarViewSkeleton />
        </div>
    );
}
