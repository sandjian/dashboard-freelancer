"use client";

import { useLocale } from "next-intl";

interface DashboardHeroHeaderProps {
    userName?: string | null;
}

export function DashboardHeroHeader({ userName }: DashboardHeroHeaderProps) {
    const locale = useLocale();
    const firstName = userName?.trim().split(/\s+/)[0] || "Freelancer";

    const title =
        locale === "es"
            ? `Buenos días, ${firstName}`
            : `Good morning, ${firstName}`;

    const subtitle =
        locale === "es"
            ? "Controlá el progreso de tus tareas y lleva el control de tus finanzas desde cerca."
            : "Track your task progress and keep a close eye on your finances.";

    return (
        <div className="flex flex-col gap-1.5 pb-6 border-b border-border relative z-10">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-foreground font-sans">
                {title}
            </h1>
            <p className="text-xs sm:text-sm md:text-base text-muted-foreground">
                {subtitle}
            </p>
        </div>
    );
}
