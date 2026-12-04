import { getTranslations } from 'next-intl/server';
import { Table, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { fetchFilteredInvoices, fetchInvoicesPages, fetchBankAccounts } from '@/lib/data';
import { BankAccount } from '@/lib/definitions';
import Pagination from '@/components/ui/pagination';
import { InvoicesTableClient } from './invoices-table-client';

export async function InvoicesTable({
  query,
  currentPage,
  year,
  month,
  status,
  accounts,
}: {
  query: string;
  currentPage: number;
  year?: number;
  month?: number;
  status: string;
  accounts?: BankAccount[];
}) {
  const [totalPages, invoices, fallbackAccounts, t] = await Promise.all([
    fetchInvoicesPages(query, year, month, status),
    fetchFilteredInvoices(query, currentPage, year, month, status),
    !accounts ? fetchBankAccounts() : Promise.resolve([]),
    getTranslations('Invoices'),
  ]);

  const bankAccounts = accounts && accounts.length > 0 ? accounts : fallbackAccounts;

  if (invoices.length === 0) {
    return (
      <div className="rounded-md border border-border/40 p-8 text-center text-muted-foreground">
        {t('noInvoicesFound')}
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col justify-between">
      {/* Se asegura min-w-full y scroll horizontal en móviles para preservar legibilidad */}
      <div className="w-full overflow-x-auto flex-1">
        <Table className="min-w-[650px]">
          <TableHeader className="bg-muted/10 sticky top-0 z-10 border-b border-border/30 backdrop-blur-sm">
            <TableRow className="border-border/30 hover:bg-transparent">
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 py-3.5 pl-4 sm:pl-6">
                {t('tableClient')}
              </TableHead>
              <TableHead className="hidden sm:table-cell text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 py-3.5">
                {t('tableIssue')}
              </TableHead>
              <TableHead className="hidden md:table-cell text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 py-3.5">
                {t('tableDue')}
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 py-3.5">
                {t('tableStatus')}
              </TableHead>
              <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 py-3.5 pr-3 sm:pr-6">
                {t('tableAmount')}
              </TableHead>
              {/* Ancho fijo estrecho para que el botón de los 3 puntos quede siempre pegado al margen derecho */}
              <TableHead className="w-[44px] py-3.5 pr-3 sm:pr-6 text-right">
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <InvoicesTableClient invoices={invoices} bankAccounts={bankAccounts} />
        </Table>
      </div>

      <div className="mt-auto border-t border-border/30 px-6 py-4 flex w-full justify-center bg-transparent">
        <Pagination totalPages={totalPages} />
      </div>
    </div>
  );
}