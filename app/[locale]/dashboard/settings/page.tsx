import { requireUser } from '@/lib/auth-guard';
import { fetchCompanies, fetchUserSettings } from '@/lib/data';
import { SettingsClient } from '@/components/dashboard/settings/settings-client';
import { getLocale } from 'next-intl/server';

export const metadata = {
  title: 'Configuración | AVALON',
};

export default async function SettingsPage() {
  const sessionUser = await requireUser();
  const [userSettings, companies, locale] = await Promise.all([
    fetchUserSettings(),
    fetchCompanies(),
    getLocale(),
  ]);

  const isEs = locale === 'es';
  const safeUser = userSettings ?? {
    id: sessionUser.id,
    name: sessionUser.name ?? null,
    email: sessionUser.email ?? '',
    image_url: sessionUser.image ?? null,
    default_currency: 'ARS' as const,
    monthly_income_goal: 0,
    monthly_spending_limit: 0,
  };

  return (
    <div className="w-full space-y-6 sm:space-y-8 text-foreground">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-foreground font-sans">
          {isEs ? 'Configuración' : 'Settings'}
        </h1>
        <p className="text-xs sm:text-sm md:text-base text-muted-foreground">
          {isEs
            ? 'Administra tu perfil, presupuesto mensual y empresas de facturación.'
            : 'Manage your profile, monthly budget and billing companies.'}
        </p>
      </div>

      <SettingsClient user={safeUser} initialCompanies={companies} />
    </div>
  );
}
