import React from "react";

export function BrandLoader({
  label = "Loading Information",
}: {
  label?: string;
}) {
  return (
    <div className="flex min-h-[38vh] flex-col items-center justify-center gap-3 text-[#00653B] dark:text-white">
      <svg
        viewBox="0 0 40 48"
        fill="currentColor"
        aria-hidden="true"
        className="h-12 w-10 animate-pulse"
      >
        <rect x="4" y="16" width="4.2" height="22" rx="2.1" opacity="0.55" />
        <rect x="11" y="10" width="4.2" height="28" rx="2.1" opacity="0.75" />
        <rect x="18" y="6" width="4.2" height="32" rx="2.1" />
        <rect x="25" y="12" width="4.2" height="26" rx="2.1" opacity="0.75" />
        <rect x="32" y="18" width="4.2" height="20" rx="2.1" opacity="0.55" />
        <circle cx="20.1" cy="43" r="2.3" />
      </svg>
      <span className="text-xs font-medium tracking-wide text-slate-600 dark:text-slate-300">
        {label}
      </span>
    </div>
  );
}
