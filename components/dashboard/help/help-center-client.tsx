"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  FileText,
  Mail,
  Receipt,
  Search,
  Settings,
  Wallet,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type TopicId =
  | "all"
  | "getting-started"
  | "cards"
  | "wallets"
  | "invoices"
  | "expenses"
  | "agenda";

interface FaqItem {
  id: string;
  topic: Exclude<TopicId, "all">;
  qEs: string;
  aEs: string;
  qEn: string;
  aEn: string;
}

const FAQS: FaqItem[] = [
  {
    id: "wallet-add",
    topic: "wallets",
    qEs: "¿Cómo agrego una nueva billetera o cuenta bancaria?",
    aEs: "Ve a Billeteras desde la barra superior y haz clic en Nueva Cuenta. Elige el tipo (banco, billetera virtual, efectivo o cuenta USD), la moneda y el saldo inicial. Quedará activa al instante para recibir cobros o pagar gastos.",
    qEn: "How do I add a new wallet or bank account?",
    aEn: "Go to Wallets from the top navigation bar and click New Account. Choose the account type, currency (ARS or USD), and initial balance. It becomes active immediately.",
  },
  {
    id: "wallet-transfer",
    topic: "wallets",
    qEs: "¿Cómo registro una transferencia entre mis propias billeteras?",
    aEs: "En la página Billeteras usa el botón Nueva Transferencia. Selecciona la cuenta origen, la cuenta destino y el monto: AVALON descuenta e incrementa ambos saldos automáticamente en una transacción atómica.",
    qEn: "How do transfers between my own wallets work?",
    aEn: "In Wallets, click New Transfer, pick the origin and destination accounts, and enter the amount. Both balances update atomically without counting as an expense or income.",
  },
  {
    id: "card-partial",
    topic: "cards",
    qEs: "¿Qué pasa si hago un pago parcial en mi tarjeta y el mes siguiente cargo el nuevo resumen?",
    aEs: "Cuando cargas un nuevo resumen en Tarjetas, AVALON cierra automáticamente cualquier resumen anterior abierto o parcialmente pagado de esa misma tarjeta. Así conservas tu historial de pagos reales sin duplicar el saldo arrastrado.",
    qEn: "What happens if I make a partial card payment and upload next month's statement?",
    aEn: "When you upload a new statement for a card, AVALON automatically closes any previous open or partially paid statement for that card so the carried-over balance is never double-counted.",
  },
  {
    id: "invoice-overdue",
    topic: "invoices",
    qEs: "¿Las facturas vencidas de meses anteriores siguen apareciendo en Ingresos?",
    aEs: "Sí. La tabla de Ingresos muestra todas tus facturas sin restringirse al mes actual y prioriza automáticamente las vencidas arriba del todo hasta que registres su cobro.",
    qEn: "Do overdue invoices from previous months stay visible in Income?",
    aEn: "Yes. The Income table shows all invoices regardless of issue month and automatically surfaces overdue ones at the top until you collect payment.",
  },
  {
    id: "invoice-company",
    topic: "invoices",
    qEs: "¿Cómo configuro mi empresa emisora para las facturas?",
    aEs: "Puedes crear o elegir tu empresa predeterminada desde Configuración → Mi Empresa, o crearla directamente al emitir una factura desde el selector Tu empresa.",
    qEn: "How do I configure my billing company for invoices?",
    aEn: "Go to Settings → Company to add billing profiles and set a default company, or create one inline while creating a new invoice.",
  },
  {
    id: "expense-limit",
    topic: "expenses",
    qEs: "¿Dónde ajusto el límite de gasto mensual?",
    aEs: "Ingresa a Configuración → Preferencias y define tu Límite de gasto mensual ($). Ese valor actualiza en tiempo real las barras progresivas de Inicio y Gastos.",
    qEn: "Where do I set my monthly spending limit?",
    aEn: "Open Settings → Preferences and enter your Monthly spending limit ($). Both the Home and Expenses progress bars update immediately.",
  },
  {
    id: "agenda-notes",
    topic: "agenda",
    qEs: "¿Cuál es la diferencia entre eventos del calendario y notas o alertas?",
    aEs: "El calendario y el cronograma diario muestran tus reuniones y tareas con horario. Las Notas y Alertas se crean por separado desde el panel lateral de Agenda, pueden vincularse a un cliente y aparecen como recordatorios prioritarios tanto en Agenda como en Inicio.",
    qEn: "What is the difference between calendar events and notes/alerts?",
    aEn: "The calendar and daily schedule display timed meetings and tasks. Notes & Alerts are created separately in the Agenda sidebar, can link to a client, and appear as priority reminders on both Agenda and Home.",
  },
  {
    id: "getting-started-profile",
    topic: "getting-started",
    qEs: "¿Cómo actualizo mi foto de perfil y moneda por defecto?",
    aEs: "Haz clic en tu avatar arriba a la derecha o en el ícono de Configuración en el dock lateral. Allí puedes actualizar tu nombre, subir una foto (optimizada automáticamente en WebP) y definir tu moneda base.",
    qEn: "How do I update my profile photo and default currency?",
    aEn: "Click your avatar at the top right or the Settings icon in the dock. You can update your name, upload a photo (automatically compressed to WebP), and set your default currency.",
  },
];

export function HelpCenterClient() {
  const locale = useLocale();
  const isEs = locale === "es";

  const [query, setQuery] = useState("");
  const [selectedTopic, setSelectedTopic] = useState<TopicId>("all");
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQS[0].id);

  const topics: {
    id: Exclude<TopicId, "all">;
    title: string;
    desc: string;
    icon: typeof BookOpen;
  }[] = [
    {
      id: "getting-started",
      title: isEs ? "Primeros pasos" : "Getting started",
      desc: isEs ? "Perfil, moneda base y onboarding" : "Profile, currency and onboarding",
      icon: BookOpen,
    },
    {
      id: "cards",
      title: isEs ? "Tarjetas y cierres" : "Cards & limits",
      desc: isEs ? "Resúmenes, pagos parciales y arrastre" : "Statements, partial payments & carryover",
      icon: CreditCard,
    },
    {
      id: "wallets",
      title: isEs ? "Billeteras y divisas" : "Wallets & FX",
      desc: isEs ? "Saldos en ARS/USD y transferencias" : "ARS/USD balances & transfers",
      icon: Wallet,
    },
    {
      id: "invoices",
      title: isEs ? "Facturas y clientes" : "Invoices & clients",
      desc: isEs ? "Cobros, empresas y vencimientos" : "Collections, companies & overdue items",
      icon: FileText,
    },
    {
      id: "expenses",
      title: isEs ? "Gastos y límite" : "Expenses & budget",
      desc: isEs ? "Límite mensual, fijos y ahorro" : "Monthly limit, fixed costs & savings",
      icon: Receipt,
    },
    {
      id: "agenda",
      title: isEs ? "Notas y agenda" : "Notes & agenda",
      desc: isEs ? "Cronograma diario y alertas de clientes" : "Daily schedule & client alerts",
      icon: CalendarClock,
    },
  ];

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQS.filter((item) => {
      if (selectedTopic !== "all" && item.topic !== selectedTopic) return false;
      if (!q) return true;
      const question = (isEs ? item.qEs : item.qEn).toLowerCase();
      const answer = (isEs ? item.aEs : item.aEn).toLowerCase();
      return question.includes(q) || answer.includes(q);
    });
  }, [query, selectedTopic, isEs]);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 1. Dark Atmospheric Search Hero */}
      <div className="relative overflow-hidden rounded-[26px] border border-white/12 bg-gradient-to-br from-zinc-950 via-neutral-900 to-zinc-800 px-5 py-10 sm:px-10 sm:py-12 text-center text-zinc-50 shadow-lg">
        <div className="pointer-events-none absolute -top-24 left-1/4 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 h-64 w-64 rounded-full bg-white/8 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-xl space-y-4">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            {isEs ? "¿Cómo podemos ayudarte?" : "How can we help?"}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300">
            {isEs
              ? "Busca entre las preguntas frecuentes o filtra por módulo."
              : "Search frequently asked questions or browse by topic below."}
          </p>

          <div className="relative flex items-center rounded-full bg-white/95 dark:bg-zinc-900/95 p-1.5 pl-4 shadow-md border border-white/20">
            <Search className="w-4 h-4 text-zinc-500 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isEs
                  ? "Buscar billeteras, tarjetas, facturas..."
                  : "Search wallets, cards, invoices..."
              }
              className="w-full bg-transparent px-3 py-1.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                aria-label="Limpiar búsqueda"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <span className="hidden sm:inline-flex items-center rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 px-4 py-1.5 text-xs font-semibold">
              {isEs ? "Buscar" : "Search"}
            </span>
          </div>
        </div>
      </div>

      {/* 2. 6 Topic Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {topics.map((topic) => {
          const Icon = topic.icon;
          const active = selectedTopic === topic.id;
          const count = FAQS.filter((f) => f.topic === topic.id).length;

          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => setSelectedTopic(active ? "all" : topic.id)}
              className={cn(
                "text-left rounded-[20px] p-5 transition-all cursor-pointer border flex items-start justify-between gap-3",
                active
                  ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)] dark:bg-white/16 dark:text-zinc-50 border-transparent shadow-md"
                  : "glass-pane border-border hover:bg-[var(--cb-glass-3)]"
              )}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <span
                  className={cn(
                    "grid h-10 w-10 shrink-0 place-items-center rounded-2xl",
                    active
                      ? "bg-white/15"
                      : "bg-[var(--cb-well)] text-foreground"
                  )}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold truncate">{topic.title}</h3>
                  <p
                    className={cn(
                      "text-xs mt-0.5 line-clamp-1",
                      active ? "opacity-80" : "text-muted-foreground"
                    )}
                  >
                    {topic.desc}
                  </p>
                  <span
                    className={cn(
                      "inline-block text-[11px] font-mono mt-2",
                      active ? "opacity-75" : "text-muted-foreground"
                    )}
                  >
                    {count} {count === 1 ? (isEs ? "guía" : "guide") : (isEs ? "guías" : "guides")}
                  </span>
                </div>
              </div>

              <ArrowUpRight
                className={cn(
                  "w-4 h-4 shrink-0 mt-0.5",
                  active ? "opacity-90" : "text-muted-foreground"
                )}
              />
            </button>
          );
        })}
      </div>

      {/* 3. FAQ Accordion + Support & System Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: FAQ */}
        <div className="lg:col-span-8 rounded-[22px] border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/70">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                {isEs ? "Preguntas frecuentes" : "Frequently asked"}
              </h3>
              <p className="text-xs text-muted-foreground">
                {filteredFaqs.length}{" "}
                {isEs ? "resultados" : "results"}
                {selectedTopic !== "all" && (
                  <button
                    type="button"
                    onClick={() => setSelectedTopic("all")}
                    className="ml-2 underline hover:text-foreground cursor-pointer"
                  >
                    {isEs ? "Ver todos" : "Show all"}
                  </button>
                )}
              </p>
            </div>
          </div>

          {filteredFaqs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-8 text-center text-xs text-muted-foreground">
              {isEs
                ? "No encontramos guías que coincidan con tu búsqueda."
                : "No guides matched your search."}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredFaqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="rounded-2xl border border-border bg-[var(--cb-well)] overflow-hidden transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full flex items-center justify-between gap-3 p-4 text-left cursor-pointer"
                    >
                      <span className="text-xs sm:text-sm font-semibold text-foreground">
                        {isEs ? faq.qEs : faq.qEn}
                      </span>
                      <ChevronDown
                        className={cn(
                          "w-4 h-4 shrink-0 text-muted-foreground transition-transform duration-200",
                          isOpen && "rotate-180"
                        )}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <p className="px-4 pb-4 text-xs sm:text-[13px] text-muted-foreground leading-relaxed">
                            {isEs ? faq.aEs : faq.aEn}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Need Help + System Status */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-[22px] p-5 sm:p-6 bg-[var(--cb-pill)] text-[var(--cb-on-pill)] dark:bg-white/14 dark:text-zinc-50 dark:border dark:border-white/20 shadow-sm space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold">
                {isEs ? "¿Todavía necesitas ayuda?" : "Still need help?"}
              </h3>
              <p className="text-xs opacity-80 leading-relaxed">
                {isEs
                  ? "Ajusta tu cuenta desde Configuración o escríbenos por soporte."
                  : "Adjust your account in Settings or reach out to our team."}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                asChild
                variant="secondary"
                size="sm"
                className="w-full justify-center bg-white/15 hover:bg-white/25 text-current border-white/20"
              >
                <Link href="/dashboard/settings">
                  <Settings className="w-3.5 h-3.5" />
                  <span>{isEs ? "Configuración" : "Settings"}</span>
                </Link>
              </Button>

              <Button
                asChild
                variant="secondary"
                size="sm"
                className="w-full justify-center bg-white text-zinc-900 hover:bg-zinc-200 border-0"
              >
                <a href="mailto:soporte@avalon.finance">
                  <Mail className="w-3.5 h-3.5" />
                  <span>{isEs ? "Escribirnos" : "Email us"}</span>
                </a>
              </Button>
            </div>
          </div>

          <div className="rounded-[22px] border border-border bg-card p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">
                {isEs ? "Estado del sistema" : "System status"}
              </h3>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isEs ? "Operativo" : "Operational"}
              </span>
            </div>

            <div className="space-y-2 text-xs text-muted-foreground">
              <div className="flex items-center justify-between py-1.5 border-b border-border/50">
                <span>Neon PostgreSQL</span>
                <span className="font-mono text-foreground">99.9%</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-border/50">
                <span>Auth & OAuth</span>
                <span className="font-mono text-foreground">OK</span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span>{isEs ? "Caché de datos" : "Data cache"}</span>
                <span className="font-mono text-foreground">OK</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
