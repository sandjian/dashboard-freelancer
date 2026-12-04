import { requireUser } from "@/lib/auth-guard";
import { DashboardHeroHeader } from "@/components/dashboard/overview/dashboard-hero-header";

export async function DashboardHeroWrapper() {
    const user = await requireUser();

    return <DashboardHeroHeader userName={user.name} />;
}

export function DashboardHeroHeaderSkeleton() {
    return (
        <div className="flex flex-col gap-2.5 pb-6 border-b border-[var(--cb-line)] relative z-10 animate-pulse">
            <div className="h-9 w-64 bg-[var(--cb-line-2)] rounded-lg" />
            <div className="h-4 w-96 max-w-full bg-[var(--cb-well)] rounded-full" />
        </div>
    );
}
