import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type ImpactCardTone = "sky" | "mint" | "lemon" | "coral" | "glass";

interface TranslucentImpactCardProps {
    title: string;
    value: string;
    subtitle?: string;
    trend?: string;
    icon: LucideIcon;
    tone?: ImpactCardTone;
    className?: string;
}

const TONE_CLASSES: Record<ImpactCardTone, string> = {
    sky: "cb-tile-sky",
    mint: "cb-tile-mint",
    lemon: "cb-tile-lemon",
    coral: "cb-tile-coral",
    glass: "glass-pane",
};

export function TranslucentImpactCard({
    title,
    value,
    subtitle,
    trend,
    icon: Icon,
    tone = "glass",
    className,
}: TranslucentImpactCardProps) {
    return (
        <div
            className={cn(
                "group relative overflow-hidden rounded-[22px] p-5 sm:p-6 transition-all duration-300 hover:-translate-y-0.5",
                TONE_CLASSES[tone],
                className
            )}
        >
            {/* Subtle glass sheen top edge */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent opacity-70" />

            {/* Header: Title + Icon + Optional Trend pill */}
            <div className="flex items-center justify-between gap-3 relative z-10">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-2 rounded-xl bg-white/60 dark:bg-white/10 text-foreground border border-white/40 dark:border-white/10 shadow-2xs transition-transform duration-300 group-hover:scale-105 shrink-0">
                        <Icon className="h-4 w-4" />
                    </div>
                    <p className="text-[12.5px] font-semibold tracking-tight text-foreground/80 truncate">
                        {title}
                    </p>
                </div>
                {trend && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/55 dark:bg-white/10 text-foreground/80 border border-white/40 dark:border-white/10 shrink-0">
                        {trend}
                    </span>
                )}
            </div>

            {/* Value Section */}
            <div className="mt-4 relative z-10">
                <div className="text-2xl sm:text-[28px] font-semibold tracking-tight leading-tight text-foreground tabular-nums">
                    {value}
                </div>
                {subtitle && (
                    <p className="text-xs text-foreground/70 mt-2 font-medium pt-2.5 border-t border-dashed border-foreground/15 truncate">
                        {subtitle}
                    </p>
                )}
            </div>
        </div>
    );
}
