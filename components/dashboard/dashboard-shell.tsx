"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname as useNextPathname, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { format } from "date-fns";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import {
  Calendar,
  Check,
  ChevronDown,
  CircleHelp,
  CreditCard,
  FileText,
  Globe,
  Image as ImageIcon,
  Landmark,
  LayoutGrid,
  LogOut,
  Moon,
  MoreHorizontal,
  Receipt,
  Settings,
  Sun,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { getDateFnsLocale } from "@/lib/date-locale";
import { logOut } from "@/lib/actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Toaster } from "@/components/ui/sonner";
import { AvalonLogo } from "@/components/brand/avalon-logo";

type WallpaperId =
  | "none"
  | "8"
  | "atardecer-dorado"
  | "bosque-bruma"
  | "brillo-invernal"
  | "costa-atardecer"
  | "horizonte-palmeras"
  | "lluvia-cristal"
  | "luz-bokeh"
  | "selva-helechos";

const EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
const IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];
const BACK: [number, number, number, number] = [0.22, 1, 0.36, 1];

const WALLPAPER_OPTS: {
  id: WallpaperId;
  label: string;
  src: string | null;
  thumb: string | null;
}[] = [
  { id: "none", label: "Mesh Mono", src: null, thumb: null },
  { id: "atardecer-dorado", label: "Atardecer Dorado", src: "/wallpapers/atardecer-dorado.webp", thumb: "/wallpapers/thumbs/atardecer-dorado.webp" },
  { id: "bosque-bruma", label: "Bosque Bruma", src: "/wallpapers/bosque-bruma.webp", thumb: "/wallpapers/thumbs/bosque-bruma.webp" },
  { id: "brillo-invernal", label: "Brillo Invernal", src: "/wallpapers/brillo-invernal.webp", thumb: "/wallpapers/thumbs/brillo-invernal.webp" },
  { id: "costa-atardecer", label: "Costa Atardecer", src: "/wallpapers/costa-atardecer.webp", thumb: "/wallpapers/thumbs/costa-atardecer.webp" },
  { id: "horizonte-palmeras", label: "Horizonte Palmeras", src: "/wallpapers/horizonte-palmeras.webp", thumb: "/wallpapers/thumbs/horizonte-palmeras.webp" },
  { id: "lluvia-cristal", label: "Lluvia Cristal", src: "/wallpapers/lluvia-cristal.webp", thumb: "/wallpapers/thumbs/lluvia-cristal.webp" },
  { id: "luz-bokeh", label: "Luz Bokeh", src: "/wallpapers/luz-bokeh.webp", thumb: "/wallpapers/thumbs/luz-bokeh.webp" },
  { id: "selva-helechos", label: "Selva Helechos", src: "/wallpapers/selva-helechos.webp", thumb: "/wallpapers/thumbs/selva-helechos.webp" },
  { id: "8", label: "Fondo 8", src: "/wallpapers/8.jpg", thumb: "/wallpapers/8.jpg" },
];

interface RouteTab {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
}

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

/**
 * Corbel-style PillTabs: two-edge gliding clip-path pill that stretches smoothly
 * toward the newly active route while keeping text contrast sharp.
 */
function CorbelPillNav({
  items,
  activeId,
  queryString,
}: {
  items: RouteTab[];
  activeId: string;
  queryString: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const l = useMotionValue(0);
  const r = useMotionValue(0);
  const t = useMotionValue(0);
  const b = useMotionValue(0);
  const op = useMotionValue(0);
  const clip = useTransform(
    [l, r, t, b],
    ([a, c, d, e]) => `inset(${d}px ${c}px ${e}px ${a}px round 999px)`
  );
  const prev = useRef<[number, number] | null>(null);
  const reduce = useReducedMotion();

  const place = useCallback(
    (animated: boolean) => {
      const box = track.current;
      if (!box) return;
      const el = box.querySelector<HTMLElement>(`[data-tab="${activeId}"]`);
      if (!el || !el.offsetWidth) {
        animate(op, 0, { duration: 0.2 });
        prev.current = null;
        return;
      }
      const W = box.scrollWidth;
      const H = box.offsetHeight;
      const L0 = el.offsetLeft;
      const R0 = W - (el.offsetLeft + el.offsetWidth);
      t.set(el.offsetTop);
      b.set(H - (el.offsetTop + el.offsetHeight));

      const p = prev.current;
      prev.current = [L0, R0];

      if (!animated || reduce || !p) {
        l.set(L0);
        r.set(R0);
        animate(op, 1, { duration: p || !animated ? 0 : 0.25 });
        return;
      }

      animate(op, 1, { duration: 0.2 });
      const right = L0 > p[0];
      animate(l, L0, {
        duration: right ? 0.52 : 0.34,
        ease: right ? IN_OUT : [0.22, 1, 0.36, 1],
      });
      animate(r, R0, {
        duration: right ? 0.34 : 0.52,
        ease: right ? [0.22, 1, 0.36, 1] : IN_OUT,
      });
    },
    [activeId, reduce, l, r, t, b, op]
  );

  useLayoutEffect(() => {
    place(true);
  }, [place]);

  useEffect(() => {
    const box = track.current;
    if (!box) return;
    const ro = new ResizeObserver(() => place(false));
    ro.observe(box);
    return () => ro.disconnect();
  }, [place]);

  const cls =
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-semibold";

  return (
    <nav
      aria-label="Navegación principal"
      className="cb-noscroll max-w-full overflow-x-auto rounded-full glass-pane"
    >
      <div ref={track} className="relative flex w-max gap-0.5 p-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeId;
          return (
            <Link
              key={item.id}
              href={`${item.href}${queryString}`}
              data-tab={item.id}
              aria-current={isActive ? "page" : undefined}
              className={`${cls} relative z-[1] transition-colors ${
                isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-[var(--cb-well)]"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {/* Gliding high-contrast pill overlay clipped to the active link */}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] flex gap-0.5 p-1 bg-[var(--cb-pill)] text-[var(--cb-on-pill)]"
          style={{ clipPath: clip, opacity: op }}
        >
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <span key={item.id} className={cls}>
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </span>
            );
          })}
        </motion.span>
      </div>
    </nav>
  );
}

function DashboardShellInner({
  children,
  user,
}: {
  children: React.ReactNode;
  user?: { name?: string | null; email?: string | null; image?: string | null };
}) {
  const t = useTranslations("Common");
  const locale = useLocale();
  const dateLocale = getDateFnsLocale(locale);
  const rawPathname = useNextPathname();
  const intlPathname = usePathname();
  const intlRouter = useRouter();
  const searchParams = useSearchParams();
  const reduce = useReducedMotion();

  const [darkMode, setDarkMode] = useState(false);
  const [wallpaper, setWallpaper] = useState<WallpaperId>("none");
  const [wallpaperOpen, setWallpaperOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);

  const year = searchParams.get("year");
  const month = searchParams.get("month");
  const queryString = year && month ? `?year=${year}&month=${month}` : "";

  const navItems: RouteTab[] = useMemo(
    () => [
      { id: "dashboard", label: t("dashboard"), href: "/dashboard", icon: LayoutGrid },
      { id: "invoices", label: t("invoices"), href: "/dashboard/finances/invoices", icon: FileText },
      { id: "expenses", label: t("expenses"), href: "/dashboard/finances/expenses", icon: Receipt },
      { id: "cards", label: t("cards"), href: "/dashboard/finances/cards", icon: CreditCard },
      { id: "banks", label: t("banking"), href: "/dashboard/finances/banks", icon: Landmark },
      { id: "clients", label: t("clients"), href: "/dashboard/finances/clients", icon: Users },
      { id: "agenda", label: t("agenda"), href: "/dashboard/agenda", icon: Calendar },
    ],
    [t]
  );

  const activeId = useMemo(() => {
    const clean = rawPathname.replace(/^\/(es|en)/, "") || "/dashboard";
    if (clean.startsWith("/dashboard/finances/invoices")) return "invoices";
    if (clean.startsWith("/dashboard/finances/expenses")) return "expenses";
    if (clean.startsWith("/dashboard/finances/cards")) return "cards";
    if (clean.startsWith("/dashboard/finances/banks")) return "banks";
    if (clean.startsWith("/dashboard/finances/clients")) return "clients";
    if (clean.startsWith("/dashboard/agenda")) return "agenda";
    if (clean.startsWith("/dashboard/settings")) return "settings";
    if (clean.startsWith("/dashboard/help")) return "help";
    return "dashboard";
  }, [rawPathname]);

  // Sync theme, definitive mono atmosphere & wallpaper on mount
  useEffect(() => {
    const d = document.documentElement;
    setDarkMode(d.classList.contains("dark"));
    d.dataset.palette = "mono";
    try {
      const storedWp = localStorage.getItem("avalon_wallpaper") as WallpaperId | null;
      if (storedWp && WALLPAPER_OPTS.some((w) => w.id === storedWp)) {
        setWallpaper(storedWp);
      }
    } catch {
      // Ignore storage limits
    }
  }, []);

  // Close wallpaper popover on Esc or outside click
  useEffect(() => {
    if (!wallpaperOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setWallpaperOpen(false);
    };
    const onDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest("[data-avalon-dock]")) {
        setWallpaperOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [wallpaperOpen]);

  const handleWallpaperChange = (next: WallpaperId) => {
    setWallpaper(next);
    try {
      localStorage.setItem("avalon_wallpaper", next);
    } catch {
      // Ignore storage limits
    }
  };

  const activeWallpaperSrc = useMemo(
    () => WALLPAPER_OPTS.find((w) => w.id === wallpaper)?.src ?? null,
    [wallpaper]
  );

  const handleThemeToggle = (btn: HTMLElement | null) => {
    const nextDark = !darkMode;
    const flip = () => {
      const d = document.documentElement;
      d.classList.toggle("dark", nextDark);
      d.dataset.theme = nextDark ? "dark" : "light";
      setDarkMode(nextDark);
      try {
        localStorage.setItem("theme", nextDark ? "dark" : "light");
      } catch {
        // Ignore
      }
    };

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    if (!doc.startViewTransition || reduce || !btn) {
      flip();
      return;
    }

    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const end = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    doc
      .startViewTransition(flip)
      .ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`],
          },
          {
            duration: 620,
            easing: "cubic-bezier(0.65, 0, 0.35, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(() => {
        // Ignore view transition cancellation
      });
  };

  const handleLocaleToggle = () => {
    const nextLocale = locale === "es" ? "en" : "es";
    intlRouter.replace(`${intlPathname}${queryString}`, { locale: nextLocale });
  };

  const currentDate = format(
    new Date(),
    locale === "es" ? "EEE, d MMM" : "EEE, MMM d",
    { locale: dateLocale }
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="avalon-glass-root relative isolate min-h-[100dvh] w-full overflow-x-clip text-foreground">
        {/* Mono Luminous Translucent Ambient Mesh + Optional Wallpaper Background */}
        <div className="avalon-mesh" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <AnimatePresence mode="sync">
          {activeWallpaperSrc && (
            <motion.div
              key={activeWallpaperSrc}
              aria-hidden="true"
              className="fixed inset-0 z-0 pointer-events-none overflow-hidden print:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: EXPO }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeWallpaperSrc}
                alt=""
                className="h-full w-full object-cover scale-[1.02]"
              />
              <div className="absolute inset-0 bg-white/25 dark:bg-black/48 transition-colors duration-300" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Corbel Floating Pill Dock: Left vertical pill on lg+, bottom floating pill bar on mobile */}
        <div className="fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 flex justify-center pointer-events-none lg:inset-x-auto lg:bottom-auto lg:left-4 lg:top-1/2 lg:-translate-y-1/2 print:hidden">
          <motion.nav
            data-avalon-dock=""
            aria-label="Herramientas y accesos rápidos"
            className="pointer-events-auto relative flex items-center gap-1 rounded-full bg-[var(--cb-dock)] p-1.5 text-[var(--cb-on-dock)] shadow-[0_20px_42px_-16px_rgba(10,20,30,0.55)] backdrop-blur-2xl border border-white/10 lg:flex-col lg:p-2"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: EXPO }}
          >
            {/* Mobile primary quick icons (< lg) */}
            <Link
              href={`/dashboard${queryString}`}
              aria-current={activeId === "dashboard" ? "page" : undefined}
              aria-label={t("dashboard")}
              className="cb-dock-btn lg:hidden"
            >
              <AvalonLogo className="w-[18px] h-[18px]" />
            </Link>
            <Link
              href={`/dashboard/finances/invoices${queryString}`}
              aria-current={activeId === "invoices" ? "page" : undefined}
              aria-label={t("invoices")}
              className="cb-dock-btn lg:hidden"
            >
              <FileText className="w-[18px] h-[18px]" />
            </Link>
            <Link
              href={`/dashboard/finances/expenses${queryString}`}
              aria-current={activeId === "expenses" ? "page" : undefined}
              aria-label={t("expenses")}
              className="cb-dock-btn lg:hidden"
            >
              <Receipt className="w-[18px] h-[18px]" />
            </Link>
            <button
              type="button"
              onClick={() => {
                setWallpaperOpen(false);
                setMoreSheetOpen((o) => !o);
              }}
              aria-label="Más páginas"
              aria-expanded={moreSheetOpen}
              className="cb-dock-btn lg:hidden"
            >
              <MoreHorizontal className="w-[18px] h-[18px]" />
            </button>

            <span className="mx-1 my-2 w-px bg-white/15 lg:hidden" aria-hidden="true" />

            {/* Wallpaper Switcher Button */}
            <button
              type="button"
              onClick={() => setWallpaperOpen((o) => !o)}
              aria-label="Fondo de pantalla"
              aria-expanded={wallpaperOpen}
              className="cb-dock-btn"
            >
              <ImageIcon className="w-[18px] h-[18px]" />
              <span className="cb-dock-tip">Fondo Glass</span>
            </button>

            {/* Locale Switcher Button */}
            <button
              type="button"
              onClick={handleLocaleToggle}
              aria-label={locale === "es" ? "Switch to English" : "Cambiar a Español"}
              className="cb-dock-btn"
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider">
                {locale.toUpperCase()}
              </span>
              <span className="cb-dock-tip">
                {locale === "es" ? "Idioma: Español → EN" : "Language: English → ES"}
              </span>
            </button>

            {/* Theme Toggle with Corbel Radial Wipe */}
            <button
              type="button"
              onClick={(e) => handleThemeToggle(e.currentTarget)}
              aria-label={darkMode ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              className="cb-dock-btn"
            >
              <motion.span
                key={darkMode ? "sun" : "moon"}
                initial={{ opacity: 0, scale: 0.75, rotate: -20 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ duration: 0.35, ease: BACK }}
                className="inline-flex"
              >
                {darkMode ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
              </motion.span>
              <span className="cb-dock-tip">{darkMode ? "Modo Claro" : "Modo Oscuro"}</span>
            </button>

            <span className="hidden lg:block lg:mx-2 lg:my-1 lg:h-px lg:w-6 bg-white/15" aria-hidden="true" />

            {/* Settings Button (Desktop Dock) */}
            <Link
              href={`/dashboard/settings${queryString}`}
              aria-current={activeId === "settings" ? "page" : undefined}
              aria-label={locale === "es" ? "Configuración" : "Settings"}
              className="cb-dock-btn hidden lg:grid"
            >
              <Settings className="w-[18px] h-[18px]" />
              <span className="cb-dock-tip">
                {locale === "es" ? "Configuración" : "Settings"}
              </span>
            </Link>

            {/* Help Center Button (Desktop Dock) */}
            <Link
              href={`/dashboard/help${queryString}`}
              aria-current={activeId === "help" ? "page" : undefined}
              aria-label={locale === "es" ? "Centro de Ayuda" : "Help Center"}
              className="cb-dock-btn hidden lg:grid"
            >
              <CircleHelp className="w-[18px] h-[18px]" />
              <span className="cb-dock-tip">
                {locale === "es" ? "Ayuda" : "Help Center"}
              </span>
            </Link>

            {/* Sign Out Button (Desktop Dock) */}
            <form action={logOut} className="hidden lg:block">
              <button type="submit" aria-label={t("signOut")} className="cb-dock-btn hover:text-rose-300">
                <LogOut className="w-[18px] h-[18px]" />
                <span className="cb-dock-tip">{t("signOut")}</span>
              </button>
            </form>

            {/* Wallpaper Picker Popover */}
            <AnimatePresence>
              {wallpaperOpen && (
                <div className="absolute bottom-[calc(100%+12px)] left-1/2 -translate-x-1/2 w-[280px] lg:bottom-auto lg:left-[calc(100%+14px)] lg:top-0 lg:translate-x-0">
                  <motion.div
                    role="dialog"
                    aria-label="Seleccionar fondo de pantalla"
                    className="glass-float cb-scroll rounded-[22px] p-3 text-foreground max-h-[380px] overflow-y-auto"
                    initial={{ opacity: 0, scale: 0.94, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: 4, transition: { duration: 0.15 } }}
                    transition={{ duration: 0.3, ease: BACK }}
                  >
                    <p className="text-xs font-semibold text-muted-foreground px-1 pb-2">
                      Fondo · Atmósfera Mono
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {WALLPAPER_OPTS.map((opt) => {
                        const selected = wallpaper === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleWallpaperChange(opt.id)}
                            className={`group relative flex flex-col overflow-hidden rounded-[13px] text-left transition-all cursor-pointer ${
                              selected
                                ? "ring-2 ring-foreground shadow-sm"
                                : "ring-1 ring-border hover:ring-foreground/40"
                            }`}
                          >
                            <div className="relative h-14 w-full overflow-hidden bg-muted">
                              {opt.thumb ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={opt.thumb}
                                  alt={opt.label}
                                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                              ) : (
                                <div className="h-full w-full bg-gradient-to-br from-zinc-200 via-stone-100 to-zinc-300 dark:from-zinc-900 dark:via-zinc-800 dark:to-black" />
                              )}
                              {selected && (
                                <span className="absolute right-1.5 top-1.5 grid h-4 w-4 place-items-center rounded-full bg-[var(--cb-pill)] text-[var(--cb-on-pill)] shadow">
                                  <Check className="w-2.5 h-2.5" />
                                </span>
                              )}
                            </div>
                            <span className="truncate px-2 py-1.5 text-[11px] font-medium bg-[var(--cb-glass-2)]">
                              {opt.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </motion.nav>
        </div>

        {/* Outer Full-Width Shell Container */}
        <div className="relative z-10 flex min-h-[100dvh] w-full flex-col">
          {/* Corbel Floating Top Bar */}
          <motion.header
            className="w-full px-4 pb-3 pt-4 sm:px-6 lg:pb-5 lg:pl-[88px] lg:pr-7 lg:pt-5 print:hidden"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EXPO }}
          >
            <div className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 lg:grid-cols-[auto_1fr_auto] lg:gap-4">
              {/* Brand Emblem */}
              <Link
                href={`/dashboard${queryString}`}
                className="inline-flex min-w-0 items-center gap-2.5 rounded-[16px] text-left group outline-none"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-[var(--cb-pill)] text-[var(--cb-on-pill)] shadow-sm transition-transform duration-300 group-hover:scale-105">
                  <AvalonLogo className="h-5 w-5" />
                </span>
                <span className="grid min-w-0 leading-tight">
                  <span className="truncate text-[17px] font-semibold tracking-tight text-foreground">
                    AVALON
                  </span>
                  <span className="hidden xl:block whitespace-nowrap text-[11px] font-medium text-muted-foreground">
                    Intelligent Finance
                  </span>
                </span>
              </Link>

              {/* Center Primary PillTabs (lg+) */}
              <div className="hidden min-w-0 justify-self-center lg:block">
                <CorbelPillNav items={navItems} activeId={activeId} queryString={queryString} />
              </div>

              {/* Right Date Pill + User Avatar */}
              <div className="flex items-center gap-2.5 justify-self-end">
                <div
                  suppressHydrationWarning
                  className="hidden xl:inline-flex h-9 items-center gap-2 rounded-full glass-pane px-3.5 text-xs font-medium text-muted-foreground capitalize"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                  <span>{currentDate}</span>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex items-center gap-2.5 rounded-full glass-pane p-1 pr-3 hover:bg-[var(--cb-glass-3)] transition-colors cursor-pointer outline-none"
                    >
                      <Avatar className="h-8 w-8 border border-[var(--cb-rim)]">
                        <AvatarImage src={user?.image || undefined} alt={user?.name || "Usuario"} />
                        <AvatarFallback className="bg-[var(--cb-pill)] text-[var(--cb-on-pill)] text-[11px] font-semibold">
                          {getInitials(user?.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="hidden sm:flex flex-col items-start leading-tight max-w-[130px]">
                        <span className="text-xs font-semibold text-foreground truncate max-w-full">
                          {user?.name || "Freelancer"}
                        </span>
                        <span className="text-[10px] text-muted-foreground truncate max-w-full">
                          {user?.email || "AVALON"}
                        </span>
                      </div>
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" />
                    </button>
                  </DropdownMenuTrigger>

                  <DropdownMenuContent
                    align="end"
                    className="w-56 glass-float border-[var(--cb-rim)] rounded-2xl p-1.5 text-foreground"
                  >
                    <DropdownMenuLabel className="px-2.5 py-2 font-normal">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {user?.name || "Freelancer"}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {user?.email || "AVALON"}
                      </p>
                    </DropdownMenuLabel>

                    <DropdownMenuSeparator className="bg-[var(--cb-line)]" />

                    <DropdownMenuItem asChild className="rounded-xl cursor-pointer gap-2.5 py-2 text-xs font-medium">
                      <Link href={`/dashboard/settings${queryString}`}>
                        <Settings className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>{locale === "es" ? "Configuración" : "Settings"}</span>
                      </Link>
                    </DropdownMenuItem>

                    <DropdownMenuItem asChild className="rounded-xl cursor-pointer gap-2.5 py-2 text-xs font-medium">
                      <Link href={`/dashboard/help${queryString}`}>
                        <CircleHelp className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>{locale === "es" ? "Centro de Ayuda" : "Help Center"}</span>
                      </Link>
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={(e) => handleThemeToggle(e.currentTarget)}
                      className="rounded-xl cursor-pointer gap-2.5 py-2 text-xs font-medium"
                    >
                      {darkMode ? (
                        <Sun className="w-3.5 h-3.5 text-muted-foreground" />
                      ) : (
                        <Moon className="w-3.5 h-3.5 text-muted-foreground" />
                      )}
                      <span>
                        {darkMode
                          ? locale === "es" ? "Modo claro" : "Light mode"
                          : locale === "es" ? "Modo oscuro" : "Dark mode"}
                      </span>
                    </DropdownMenuItem>

                    <DropdownMenuSeparator className="bg-[var(--cb-line)]" />

                    <form action={logOut}>
                      <button
                        type="submit"
                        className="w-full flex items-center gap-2.5 rounded-xl px-2 py-2 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>{t("signOut")}</span>
                      </button>
                    </form>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </motion.header>

          {/* Main Content Canvas (full-width outer, transparent max-w-7xl inner) */}
          <main className="w-full min-w-0 flex-1 px-4 pb-[108px] pt-1 sm:px-6 lg:pb-10 lg:pl-[88px] lg:pr-7">
            <div className="mx-auto w-full max-w-7xl">
              {children}
            </div>
          </main>
        </div>

        {/* Mobile Floating More Sheet (< lg) */}
        <AnimatePresence>
          {moreSheetOpen && (
            <>
              <motion.button
                type="button"
                aria-label="Cerrar menú"
                onClick={() => setMoreSheetOpen(false)}
                className="fixed inset-0 z-[44] cursor-default bg-black/30 backdrop-blur-[3px] lg:hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label="Todas las secciones"
                className="glass-float cb-scroll fixed inset-x-3 bottom-[calc(max(12px,env(safe-area-inset-bottom))+68px)] z-[45] mx-auto max-h-[calc(100dvh-110px)] max-w-[380px] overflow-y-auto rounded-[24px] p-3 text-foreground lg:hidden"
                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.98, transition: { duration: 0.16 } }}
                transition={{ duration: 0.32, ease: BACK }}
              >
                <div className="flex items-center justify-between px-2 pb-2 pt-1 border-b border-[var(--cb-line)]">
                  <span className="text-sm font-semibold">Navegación</span>
                  <button
                    type="button"
                    onClick={() => setMoreSheetOpen(false)}
                    aria-label="Cerrar"
                    className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-[var(--cb-well)] hover:text-foreground"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <ul className="mt-2 grid gap-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = item.id === activeId;
                    return (
                      <li key={item.id}>
                        <Link
                          href={`${item.href}${queryString}`}
                          onClick={() => setMoreSheetOpen(false)}
                          className={`flex h-11 w-full items-center gap-3 rounded-[14px] px-3 text-sm font-semibold transition-colors ${
                            isActive
                              ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]"
                              : "hover:bg-[var(--cb-well)] text-foreground"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-3 pt-3 border-t border-[var(--cb-line)] flex flex-wrap items-center justify-between gap-2 px-1">
                  <Link
                    href={`/dashboard/settings${queryString}`}
                    onClick={() => setMoreSheetOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cb-well)] px-3 py-1.5 text-xs font-semibold text-foreground"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>{locale === "es" ? "Configuración" : "Settings"}</span>
                  </Link>

                  <Link
                    href={`/dashboard/help${queryString}`}
                    onClick={() => setMoreSheetOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cb-well)] px-3 py-1.5 text-xs font-semibold text-foreground"
                  >
                    <CircleHelp className="w-3.5 h-3.5" />
                    <span>{locale === "es" ? "Ayuda" : "Help"}</span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleLocaleToggle}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cb-well)] px-3 py-1.5 text-xs font-semibold text-foreground"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>{locale === "es" ? "ES" : "EN"}</span>
                  </button>

                  <form action={logOut}>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-3 py-1.5 text-xs font-semibold text-destructive"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{t("signOut")}</span>
                    </button>
                  </form>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        <Toaster />
      </div>
    </MotionConfig>
  );
}

export function DashboardShell({
  children,
  user,
}: {
  children: React.ReactNode;
  user?: { name?: string | null; email?: string | null; image?: string | null };
}) {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[var(--cb-bg)]" />}>
      <DashboardShellInner user={user}>{children}</DashboardShellInner>
    </Suspense>
  );
}
