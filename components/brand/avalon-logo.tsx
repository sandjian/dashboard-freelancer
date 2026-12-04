import * as React from "react";
import { cn } from "@/lib/utils";

export function AvalonLogo({
  className,
  accentClassName = "fill-[#7ce8c8]",
}: {
  className?: string;
  accentClassName?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-6 w-6", className)}
      aria-hidden="true"
    >
      {/* Left main prism wing */}
      <path d="M30.5 7L10 55H20.8L30.5 31.2V7Z" fill="currentColor" />
      {/* Right upper prism facet */}
      <path d="M33.5 7V24.5L43.2 44.5L47.5 36.2L33.5 7Z" fill="currentColor" fillOpacity="0.88" />
      {/* Right lower leg */}
      <path d="M40.5 41.5L46.4 55H54L45.2 36.8L40.5 41.5Z" fill="currentColor" />
      {/* Ascending mint-cyan growth ribbon cutting through the prism */}
      <path
        d="M21.5 55L47.2 31.4L44.2 25.4L25.4 42.4L21.5 55Z"
        className={accentClassName}
      />
      {/* Left inner base facet */}
      <path d="M10 55H19.4L23.5 45.2L10 55Z" fill="currentColor" fillOpacity="0.65" />
    </svg>
  );
}
