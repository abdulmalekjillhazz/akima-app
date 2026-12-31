import React from "react";

/**
 * Minimalist geometric vertical-bar emblem placeholder (palm-tree emblem removed).
 */
export function PalmMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 48"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <rect x="4" y="16" width="4.2" height="22" rx="2.1" />
      <rect x="11" y="10" width="4.2" height="28" rx="2.1" />
      <rect x="18" y="6" width="4.2" height="32" rx="2.1" />
      <rect x="25" y="12" width="4.2" height="26" rx="2.1" />
      <rect x="32" y="18" width="4.2" height="20" rx="2.1" />
      <circle cx="20.1" cy="43" r="2.3" />
    </svg>
  );
}
