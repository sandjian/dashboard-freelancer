'use client';

import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function PrintInvoiceButton({ label }: { label: string }) {
  return (
    <Button
      type="button"
      onClick={() => window.print()}
      className="gap-2 print:hidden"
    >
      <Printer className="w-4 h-4" />
      <span>{label}</span>
    </Button>
  );
}
