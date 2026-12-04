import {
    fetchDashboardData,
    fetchInvoiceStats,
    fetchExpenseStats,
    fetchBankAccounts,
    fetchCardsWithMonthlyStatement,
    fetchVendors,
    fetchExpenseCategories,
    fetchCards,
} from "@/lib/data";
import { OverviewKpisGrid } from "@/components/dashboard/overview/overview-kpis-grid";

export async function OverviewKpisWrapper({
    year,
    month,
}: {
    year: number;
    month: number;
}) {
    const [
        dashboardData,
        invoiceStats,
        expenseStats,
        bankAccounts,
        cardsWithStatements,
        vendors,
        categories,
        cards,
    ] = await Promise.all([
        fetchDashboardData(),
        fetchInvoiceStats(year, month),
        fetchExpenseStats(year, month),
        fetchBankAccounts(),
        fetchCardsWithMonthlyStatement(year, month),
        fetchVendors(),
        fetchExpenseCategories(),
        fetchCards(),
    ]);

    let payablesAmount = 0;
    let payablesCount = 0;
    for (const card of cardsWithStatements) {
        if (card.statement && card.statement.status !== "paid") {
            const remaining = Math.max(
                0,
                card.statement.totalAmount - (card.statement.paidAmount ?? 0)
            );
            if (remaining > 0) {
                payablesAmount += remaining;
                payablesCount += 1;
            }
        }
    }

    return (
        <OverviewKpisGrid
            totalBankARS={dashboardData.metrics.totalBankARS}
            totalBankUSD={dashboardData.metrics.totalBankUSD}
            bankAccounts={bankAccounts}
            incomeAmount={invoiceStats.facturadoAmount}
            incomeCount={invoiceStats.facturadoCount}
            receivableAmount={invoiceStats.pendienteAmount}
            receivableCount={invoiceStats.pendienteCount}
            expensesAmount={expenseStats.totalAmount}
            expensesCount={expenseStats.totalCount}
            payablesAmount={payablesAmount}
            payablesCount={payablesCount}
            vendors={vendors}
            categories={categories}
            cards={cards}
        />
    );
}
