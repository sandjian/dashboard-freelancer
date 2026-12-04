import {
    fetchAgendaNotes,
    fetchUpcomingDues,
    fetchExpenseStats,
    fetchDashboardData,
    fetchUserSettings,
} from "@/lib/data";
import { OperationalFocusPanel } from "@/components/dashboard/overview/operational-focus-panel";

export async function OperationalFocusWrapper({
    year,
    month,
}: {
    year?: number;
    month?: number;
}) {
    const now = new Date();
    const targetYear = year ?? now.getFullYear();
    const targetMonth = month ?? now.getMonth() + 1;

    const [agendaNotes, upcomingDues, expenseStats, dashboardData, userSettings] = await Promise.all([
        fetchAgendaNotes(),
        fetchUpcomingDues(),
        fetchExpenseStats(targetYear, targetMonth),
        fetchDashboardData(),
        fetchUserSettings(),
    ]);

    const currentSpent = expenseStats.totalAmount;
    const configuredLimit = userSettings?.monthly_spending_limit ?? 0;
    const spendingLimit =
        configuredLimit > 0
            ? configuredLimit
            : dashboardData.metrics.burnRate > 0
                ? dashboardData.metrics.burnRate
                : Math.max(500000, currentSpent * 1.35);

    return (
        <OperationalFocusPanel
            agendaNotes={agendaNotes}
            upcomingDues={upcomingDues}
            currentSpent={currentSpent}
            spendingLimit={spendingLimit}
        />
    );
}
