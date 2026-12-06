'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { FileText, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface KpiCarouselSlide {
  monthLabel: string;
  value: string;
  subtitle?: string;
}

export function InvoiceKpiCarousel({
  title,
  href,
  icon,
  variant = 'default',
  slides,
}: {
  title: string;
  href: string;
  icon: 'trending' | 'file';
  variant?: 'primary' | 'default';
  slides: KpiCarouselSlide[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 7500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const current = slides[activeIndex] || slides[0];
  const Icon = icon === 'trending' ? TrendingUp : FileText;

  const isPrimary = variant === 'primary';

  return (
    <Link
      href={href}
      className={cn(
        'rounded-[18px] p-4 shadow-sm flex flex-col justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5',
        isPrimary
          ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)] dark:bg-white/14 dark:text-zinc-50 dark:border dark:border-white/20'
          : 'bg-card border border-border/80'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            'text-xs font-medium',
            isPrimary ? 'opacity-85' : 'text-muted-foreground'
          )}
        >
          {title}
        </span>
        <span
          className={cn(
            'grid h-7 w-7 place-items-center rounded-xl',
            isPrimary ? 'bg-white/15' : 'bg-muted/70 text-foreground'
          )}
        >
          <Icon className="w-3.5 h-3.5" />
        </span>
      </div>

      <div className="min-h-[44px] flex flex-col justify-end overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeIndex}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="text-xl sm:text-2xl font-semibold tracking-tight tabular-nums leading-none">
              {current?.value}
            </p>
            <p
              className={cn(
                'text-[11px] mt-1.5 capitalize',
                isPrimary ? 'opacity-75' : 'text-muted-foreground'
              )}
            >
              {current?.monthLabel}
              {current?.subtitle ? ` · ${current.subtitle}` : ''}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Solo los dos puntos de los dos meses */}
      <div className="flex items-center gap-1.5 pt-0.5">
        {slides.map((_, idx) => (
          <span
            key={idx}
            className={cn(
              'h-1.5 rounded-full transition-all duration-300',
              idx === activeIndex
                ? isPrimary
                  ? 'w-4 bg-current'
                  : 'w-4 bg-foreground'
                : isPrimary
                  ? 'w-1.5 bg-current/35'
                  : 'w-1.5 bg-muted-foreground/35'
            )}
          />
        ))}
      </div>
    </Link>
  );
}
