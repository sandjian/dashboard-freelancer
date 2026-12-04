"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  Camera,
  Check,
  Loader2,
  LogOut,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { compressImageToDataUrl } from "@/lib/image-compress";
import {
  setDefaultCompany,
  updateFinancialPreferences,
  updateProfileSettings,
} from "@/lib/actions/settings";
import { createCompanyInline, logOut } from "@/lib/actions";
import type { Company } from "@/lib/definitions";
import type { UserSettings } from "@/lib/data";
import { cn } from "@/lib/utils";

type SettingsTab = "profile" | "preferences" | "company" | "security";

function getInitials(name?: string | null) {
  if (!name) return "AV";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

export function SettingsClient({
  user,
  initialCompanies,
}: {
  user: UserSettings;
  initialCompanies: Company[];
}) {
  const locale = useLocale();
  const router = useRouter();
  const isEs = locale === "es";

  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [isPending, startTransition] = useTransition();

  // Profile state
  const [fullName, setFullName] = useState(user.name || "");
  const [avatarUrl, setAvatarUrl] = useState(user.image_url || "");

  // Financial preferences state
  const [defaultCurrency, setDefaultCurrency] = useState<"ARS" | "USD">(
    user.default_currency
  );
  const [monthlyIncomeGoal, setMonthlyIncomeGoal] = useState(
    String(user.monthly_income_goal || 0)
  );
  const [monthlySpendingLimit, setMonthlySpendingLimit] = useState(
    String(user.monthly_spending_limit || 0)
  );

  // Companies state
  const [companies, setCompanies] = useState<Company[]>(initialCompanies);
  const [showNewCompany, setShowNewCompany] = useState(false);
  const [newCompName, setNewCompName] = useState("");
  const [newCompTaxId, setNewCompTaxId] = useState("");
  const [newCompEmail, setNewCompEmail] = useState("");
  const [newCompPhone, setNewCompPhone] = useState("");
  const [newCompAddress, setNewCompAddress] = useState("");

  const tabs: { id: SettingsTab; label: string; icon: typeof User }[] = [
    { id: "profile", label: isEs ? "Perfil" : "Profile", icon: User },
    {
      id: "preferences",
      label: isEs ? "Preferencias" : "Preferences",
      icon: SlidersHorizontal,
    },
    { id: "company", label: isEs ? "Mi Empresa" : "Company", icon: Building2 },
    { id: "security", label: isEs ? "Seguridad" : "Security", icon: ShieldCheck },
  ];

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, {
        maxSize: 256,
        quality: 0.82,
      });
      setAvatarUrl(compressed);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "No se pudo procesar la imagen."
      );
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const fd = new FormData();
      fd.set("name", fullName);
      if (avatarUrl) fd.set("image_url", avatarUrl);
      const res = await updateProfileSettings(fd);
      if (res.success) {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const fd = new FormData();
      fd.set("default_currency", defaultCurrency);
      fd.set("monthly_income_goal", monthlyIncomeGoal || "0");
      fd.set("monthly_spending_limit", monthlySpendingLimit || "0");
      const res = await updateFinancialPreferences(fd);
      if (res.success) {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleCreateCompany = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createCompanyInline({
        name: newCompName,
        tax_id: newCompTaxId,
        email: newCompEmail,
        phone: newCompPhone,
        address: newCompAddress,
      });
      if (res.success && res.company) {
        setCompanies((prev) => [...prev, res.company!]);
        setNewCompName("");
        setNewCompTaxId("");
        setNewCompEmail("");
        setNewCompPhone("");
        setNewCompAddress("");
        setShowNewCompany(false);
        toast.success(isEs ? "Empresa creada correctamente" : "Company created");
      } else {
        toast.error(res.message || "Error al crear la empresa");
      }
    });
  };

  const handleSetDefaultCompany = (id: string) => {
    startTransition(async () => {
      const res = await setDefaultCompany(id);
      if (res.success) {
        setCompanies((prev) =>
          prev.map((c) => ({ ...c, is_default: c.id === id }))
        );
        toast.success(
          isEs ? "Empresa predeterminada actualizada" : "Default company updated"
        );
      } else {
        toast.error(res.message || "Error");
      }
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Navigation Rail */}
      <nav
        aria-label={isEs ? "Secciones de configuración" : "Settings sections"}
        className="lg:col-span-3 rounded-[22px] glass-pane p-2.5 space-y-1"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "w-full flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all cursor-pointer text-left",
                isActive
                  ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)] dark:bg-white/14 dark:text-zinc-50 dark:border dark:border-white/20 shadow-xs"
                  : "text-muted-foreground hover:bg-[var(--cb-well)] hover:text-foreground"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right Content Panel */}
      <div className="lg:col-span-9">
        <AnimatePresence mode="wait">
          {activeTab === "profile" && (
            <motion.form
              key="profile"
              onSubmit={handleSaveProfile}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="rounded-[22px] border border-border bg-card p-5 sm:p-7 shadow-sm space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border/70">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    {isEs ? "Información personal" : "Personal information"}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {isEs
                      ? "Así es como se muestra tu perfil en AVALON."
                      : "This is how your profile appears across AVALON."}
                  </p>
                </div>

                <Button type="submit" disabled={isPending} className="h-9 px-5">
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isEs ? "Guardar cambios" : "Save changes"}</span>
                </Button>
              </div>

              {/* Avatar Row */}
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Avatar className="h-16 w-16 border border-[var(--cb-rim)] shadow-sm">
                    <AvatarImage src={avatarUrl || undefined} alt={fullName} />
                    <AvatarFallback className="bg-[var(--cb-pill)] text-[var(--cb-on-pill)] text-base font-semibold">
                      {getInitials(fullName)}
                    </AvatarFallback>
                  </Avatar>
                  <label
                    htmlFor="avatar-upload"
                    className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full bg-[var(--cb-pill)] text-[var(--cb-on-pill)] border-2 border-card shadow-sm cursor-pointer hover:scale-105 transition-transform"
                    title={isEs ? "Cambiar foto" : "Change photo"}
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <input
                      id="avatar-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarFile}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {fullName || "Freelancer"}
                  </p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
              </div>

              {/* Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="settings-name" className="text-xs font-medium text-muted-foreground">
                    {isEs ? "Nombre completo" : "Full name"}
                  </Label>
                  <Input
                    id="settings-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-10 rounded-xl bg-background border-border text-sm"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="settings-email" className="text-xs font-medium text-muted-foreground">
                    {isEs ? "Correo electrónico" : "Email"}
                  </Label>
                  <Input
                    id="settings-email"
                    value={user.email}
                    disabled
                    className="h-10 rounded-xl bg-muted/40 border-border text-sm text-muted-foreground"
                  />
                </div>
              </div>
            </motion.form>
          )}

          {activeTab === "preferences" && (
            <motion.form
              key="preferences"
              onSubmit={handleSavePreferences}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="rounded-[22px] border border-border bg-card p-5 sm:p-7 shadow-sm space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border/70">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    {isEs ? "Preferencias financieras y presupuesto" : "Financial preferences & budget"}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {isEs
                      ? "Configura tu moneda base, meta mensual y límite de gasto mensual."
                      : "Set your default currency, monthly income goal and spending limit."}
                  </p>
                </div>

                <Button type="submit" disabled={isPending} className="h-9 px-5">
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isEs ? "Guardar cambios" : "Save changes"}</span>
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground">
                    {isEs ? "Moneda principal" : "Default currency"}
                  </Label>
                  <Select
                    value={defaultCurrency}
                    onValueChange={(v) => setDefaultCurrency(v as "ARS" | "USD")}
                  >
                    <SelectTrigger className="h-10 rounded-xl bg-background border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border">
                      <SelectItem value="ARS">ARS ($ Pesos)</SelectItem>
                      <SelectItem value="USD">USD (US$ Dólares)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="spending-limit" className="text-xs font-medium text-muted-foreground">
                    {isEs ? "Límite de gasto mensual ($)" : "Monthly spending limit ($)"}
                  </Label>
                  <Input
                    id="spending-limit"
                    type="number"
                    min="0"
                    step="100"
                    value={monthlySpendingLimit}
                    onChange={(e) => setMonthlySpendingLimit(e.target.value)}
                    className="h-10 rounded-xl bg-background border-border font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="income-goal" className="text-xs font-medium text-muted-foreground">
                    {isEs ? "Objetivo de ingreso mensual ($)" : "Monthly income goal ($)"}
                  </Label>
                  <Input
                    id="income-goal"
                    type="number"
                    min="0"
                    step="100"
                    value={monthlyIncomeGoal}
                    onChange={(e) => setMonthlyIncomeGoal(e.target.value)}
                    className="h-10 rounded-xl bg-background border-border font-mono"
                  />
                </div>
              </div>
            </motion.form>
          )}

          {activeTab === "company" && (
            <motion.div
              key="company"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="rounded-[22px] border border-border bg-card p-5 sm:p-7 shadow-sm space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border/70">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    {isEs ? "Empresas de facturación" : "Billing companies"}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {isEs
                      ? "Selecciona tu empresa predeterminada o agrega una nueva razón social para tus facturas."
                      : "Select your default company or add a new billing profile for invoices."}
                  </p>
                </div>

                <Button
                  type="button"
                  onClick={() => setShowNewCompany((v) => !v)}
                  className="h-9 px-4"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isEs ? "Nueva empresa" : "New company"}</span>
                </Button>
              </div>

              {showNewCompany && (
                <form
                  onSubmit={handleCreateCompany}
                  className="rounded-2xl border border-border bg-[var(--cb-well)] p-4 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">{isEs ? "Nombre / Razón Social" : "Company Name"}</Label>
                      <Input
                        value={newCompName}
                        onChange={(e) => setNewCompName(e.target.value)}
                        required
                        className="h-9 rounded-xl bg-background border-border text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">CUIT / Tax ID</Label>
                      <Input
                        value={newCompTaxId}
                        onChange={(e) => setNewCompTaxId(e.target.value)}
                        className="h-9 rounded-xl bg-background border-border text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Email</Label>
                      <Input
                        type="email"
                        value={newCompEmail}
                        onChange={(e) => setNewCompEmail(e.target.value)}
                        className="h-9 rounded-xl bg-background border-border text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{isEs ? "Teléfono" : "Phone"}</Label>
                      <Input
                        value={newCompPhone}
                        onChange={(e) => setNewCompPhone(e.target.value)}
                        className="h-9 rounded-xl bg-background border-border text-xs"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{isEs ? "Dirección fiscal" : "Business address"}</Label>
                    <Input
                      value={newCompAddress}
                      onChange={(e) => setNewCompAddress(e.target.value)}
                      className="h-9 rounded-xl bg-background border-border text-xs"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowNewCompany(false)}
                    >
                      {isEs ? "Cancelar" : "Cancel"}
                    </Button>
                    <Button type="submit" size="sm" disabled={isPending}>
                      {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{isEs ? "Guardar empresa" : "Save company"}</span>
                    </Button>
                  </div>
                </form>
              )}

              {companies.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-6 text-center text-xs text-muted-foreground">
                  {isEs
                    ? "Aún no registraste ninguna empresa emisora."
                    : "No billing companies registered yet."}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {companies.map((comp) => (
                    <div
                      key={comp.id}
                      className={cn(
                        "rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all",
                        comp.is_default
                          ? "border-foreground/40 bg-[var(--cb-glass-2)] shadow-xs"
                          : "border-border bg-[var(--cb-well)]"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-foreground truncate">
                            {comp.name}
                          </h3>
                          {comp.tax_id && (
                            <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
                              {comp.tax_id}
                            </p>
                          )}
                        </div>
                        {comp.is_default && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cb-pill)] text-[var(--cb-on-pill)] px-2.5 py-0.5 text-[10px] font-semibold">
                            <Check className="w-2.5 h-2.5" />
                            {isEs ? "Principal" : "Default"}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-muted-foreground space-y-0.5">
                        {comp.email && <p className="truncate">{comp.email}</p>}
                        {comp.address && <p className="truncate">{comp.address}</p>}
                      </div>

                      {!comp.is_default && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => handleSetDefaultCompany(comp.id)}
                          className="w-full justify-center h-8 text-xs"
                        >
                          {isEs ? "Establecer como principal" : "Set as default"}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "security" && (
            <motion.div
              key="security"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="rounded-[22px] border border-border bg-card p-5 sm:p-7 shadow-sm space-y-6"
            >
              <div className="pb-5 border-b border-border/70">
                <h2 className="text-base font-semibold text-foreground">
                  {isEs ? "Seguridad y sesión" : "Security & session"}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isEs
                    ? "Administra el acceso a tu cuenta."
                    : "Manage your account access."}
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-[var(--cb-well)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {isEs ? "Sesión activa" : "Active session"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {user.email}
                  </p>
                </div>

                <form action={logOut}>
                  <Button type="submit" variant="destructive" size="sm" className="gap-1.5">
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{isEs ? "Cerrar sesión" : "Sign out"}</span>
                  </Button>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
