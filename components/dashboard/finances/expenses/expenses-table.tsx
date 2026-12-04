import { fetchFilteredExpenses, fetchExpensesPages } from '@/lib/data';
import { getTranslations } from 'next-intl/server';
import { Table, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import Pagination from '@/components/ui/pagination';
import { Clock } from 'lucide-react';
import { ExpensesTableClient } from './expenses-table-client';

export async function ExpensesTable({
  query,
  currentPage,
  year,
  month,
  categoryId,
  status,
  cardId,
}: {
  query: string;
  currentPage: number;
  year: number;
  month: number;
  categoryId: string | null;
  status: string | null;
  cardId?: string | null;
}) {
  const [expenses, totalPages, t] = await Promise.all([
    fetchFilteredExpenses(query, currentPage, year, month, categoryId, status, cardId),
    fetchExpensesPages(query, year, month, categoryId, status, cardId),
    getTranslations('Expenses'),
  ]);

  if (expenses.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card/50 p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
        <Clock className="w-8 h-8 text-muted-foreground/40 mb-1" />
        <p className="font-medium text-foreground">{t('noExpenses')}</p>
        <p className="text-xs">{t('noExpensesDescription')}</p>
      </div>
    );
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <div className="h-full flex flex-col justify-between">
      <div className="w-full overflow-x-auto flex-1">
        <Table className="min-w-[650px]">
          <TableHeader className="bg-muted/10 sticky top-0 z-10 border-b border-border/30 backdrop-blur-sm">
            <TableRow className="border-border/30 hover:bg-transparent">
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 py-3.5 pl-4 sm:pl-6 w-[85px]">
                {t('tableDate')}
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 py-3.5">
                {t('tableConcept')}
              </TableHead>
              <TableHead className="hidden sm:table-cell text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 py-3.5">
                {t('tableCategory')}
              </TableHead>
              <TableHead className="hidden md:table-cell text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 py-3.5">
                {t('tableMethod')}
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 py-3.5">
                {t('tableStatus')}
              </TableHead>
              <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 py-3.5 pr-3 sm:pr-6">
                {t('tableAmount')}
              </TableHead>
              <TableHead className="w-[44px] py-3.5 pr-3 sm:pr-6 text-right">
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <ExpensesTableClient expenses={expenses} year={year} month={month} />
        </Table>
      </div>

      <div className="mt-auto border-t border-border/30 px-4 sm:px-6 py-4 flex w-full justify-center bg-transparent">
        <Pagination totalPages={totalPages} />
      </div>
    </div>
  );
}