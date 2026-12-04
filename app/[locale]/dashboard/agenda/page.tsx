import { requireUser } from '@/lib/auth-guard';
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AgendaEventsWrapper } from "@/components/dashboard/agenda/agenda-events-wrapper";
import { CalendarViewSkeleton } from "@/components/dashboard/skeletons";

export default async function AgendaPage() {
    await requireUser();
    const t = await getTranslations("Agenda");

    return (
        <div className="w-full space-y-6 sm:space-y-8 text-foreground">
            <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-semibold text-foreground tracking-tight">
                        {t("title")}
                    </h1>
                </div>
            </div>

            <Suspense fallback={<CalendarViewSkeleton />}>
                <AgendaEventsWrapper />
            </Suspense>
        </div>
    );
}
