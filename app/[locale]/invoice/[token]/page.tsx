import { notFound } from 'next/navigation';
import { verifyInvoiceToken } from '@/lib/invoice-token';
import { fetchPublicInvoiceById } from '@/lib/data';
import { formatCurrency } from '@/lib/utils';
import { PrintInvoiceButton } from '@/components/dashboard/finances/invoices/print-invoice-button';
import { Badge } from '@/components/ui/badge';

export default async function PublicInvoicePage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { locale, token } = await params;
  const isEs = locale === 'es';

  const invoiceId = verifyInvoiceToken(decodeURIComponent(token));
  if (!invoiceId) {
    notFound();
  }

  const invoice = await fetchPublicInvoiceById(invoiceId);
  if (!invoice) {
    notFound();
  }

  const isPaid = ['facturado', 'paid', 'pagado', 'cobrado'].includes(invoice.status.toLowerCase());
  const statusLabel = isPaid
    ? isEs ? 'Pagada' : 'Paid'
    : invoice.status.toLowerCase() === 'vencido'
      ? isEs ? 'Vencida' : 'Overdue'
      : isEs ? 'Pendiente' : 'Pending';

  const subtotal = invoice.items.reduce((acc, item) => acc + item.totalPrice, 0);

  return (
    <div className="min-h-screen bg-muted/30 py-8 px-4 sm:px-6 print:bg-white print:py-0 print:px-0">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-between print:hidden">
          <span className="text-xs font-medium text-muted-foreground">
            {isEs ? 'Comprobante de Factura' : 'Invoice Receipt'}
          </span>
          <PrintInvoiceButton label={isEs ? 'Descargar / Imprimir PDF' : 'Download / Print PDF'} />
        </div>

        <div className="rounded-2xl border border-border bg-card text-card-foreground shadow-sm p-6 sm:p-10 space-y-8 print:border-0 print:shadow-none print:p-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-border pb-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {isEs ? 'Factura' : 'Invoice'}
              </p>
              <h1 className="text-2xl font-bold tracking-tight mt-1">
                {invoice.invoiceNumber || `#${invoice.id.slice(0, 8)}`}
              </h1>
              <p className="text-xs text-muted-foreground mt-1">
                {isEs ? 'Emitida:' : 'Issued:'}{' '}
                {invoice.issueDate.toLocaleDateString(isEs ? 'es-AR' : 'en-US')}
                {' · '}
                {isEs ? 'Vence:' : 'Due:'}{' '}
                {invoice.dueDate.toLocaleDateString(isEs ? 'es-AR' : 'en-US')}
              </p>
            </div>
            <Badge
              variant={isPaid ? 'default' : 'secondary'}
              className={
                isPaid
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 w-fit'
                  : 'w-fit'
              }
            >
              {statusLabel}
            </Badge>
          </div>

          {/* Emisor y Cliente */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {isEs ? 'De' : 'From'}
              </p>
              <p className="font-semibold text-foreground">
                {invoice.company?.name || 'AVALON'}
              </p>
              {invoice.company?.address && (
                <p className="text-xs text-muted-foreground">{invoice.company.address}</p>
              )}
              {invoice.company?.email && (
                <p className="text-xs text-muted-foreground">{invoice.company.email}</p>
              )}
              {invoice.company?.taxId && (
                <p className="text-xs text-muted-foreground">CUIT/ID: {invoice.company.taxId}</p>
              )}
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {isEs ? 'Para' : 'Bill To'}
              </p>
              <p className="font-semibold text-foreground">{invoice.client.name}</p>
              {invoice.client.brand && (
                <p className="text-xs text-muted-foreground">{invoice.client.brand}</p>
              )}
              {invoice.client.email && (
                <p className="text-xs text-muted-foreground">{invoice.client.email}</p>
              )}
            </div>
          </div>

          {/* Items */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground uppercase tracking-wider">
                  <th className="text-left py-2.5 font-medium">{isEs ? 'Descripción' : 'Description'}</th>
                  <th className="text-right py-2.5 font-medium">{isEs ? 'Cant.' : 'Qty'}</th>
                  <th className="text-right py-2.5 font-medium">{isEs ? 'Precio' : 'Price'}</th>
                  <th className="text-right py-2.5 font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {invoice.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-3 pr-4 text-foreground">{item.description}</td>
                    <td className="py-3 text-right tabular-nums text-muted-foreground">{item.quantity}</td>
                    <td className="py-3 text-right tabular-nums text-muted-foreground">
                      {formatCurrency(item.unitPrice)}
                    </td>
                    <td className="py-3 text-right tabular-nums font-medium text-foreground">
                      {formatCurrency(item.totalPrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totales */}
          <div className="border-t border-border pt-4 flex flex-col items-end space-y-1.5 text-sm">
            {invoice.discount > 0 && (
              <>
                <div className="flex justify-between w-full max-w-[240px] text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between w-full max-w-[240px] text-muted-foreground">
                  <span>{isEs ? 'Descuento' : 'Discount'} ({invoice.discount}%)</span>
                  <span className="tabular-nums">-{formatCurrency(subtotal * (invoice.discount / 100))}</span>
                </div>
              </>
            )}
            <div className="flex justify-between w-full max-w-[240px] text-base font-bold text-foreground pt-1">
              <span>Total</span>
              <span className="tabular-nums">{formatCurrency(invoice.amount)}</span>
            </div>
          </div>

          {invoice.notes && (
            <div className="border-t border-border pt-4 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground mb-1">{isEs ? 'Notas' : 'Notes'}</p>
              <p className="whitespace-pre-line">{invoice.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
