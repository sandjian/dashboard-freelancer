import { requireUser } from '@/lib/auth-guard';
import { getLocale } from 'next-intl/server';
import { HelpCenterClient } from '@/components/dashboard/help/help-center-client';

export const metadata = {
  title: 'Centro de Ayuda | AVALON',
};

export default async function HelpPage() {
  await requireUser();
  const locale = await getLocale();
  const isEs = locale === 'es';

  return (
    <div className="w-full space-y-6 sm:space-y-8 text-foreground">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-foreground font-sans">
          {isEs ? 'Centro de Ayuda' : 'Help Center'}
        </h1>
        <p className="text-xs sm:text-sm md:text-base text-muted-foreground">
          {isEs
            ? 'Guías, respuestas rápidas y estado del sistema.'
            : 'Guides, quick answers and system status.'}
        </p>
      </div>

      <HelpCenterClient />
    </div>
  );
}
