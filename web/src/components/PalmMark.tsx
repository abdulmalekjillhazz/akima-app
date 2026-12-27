import React from "react";

/**
 * Minimalist stylized date-palm emblem used as the portal icon across header and cards.
 */
export function PalmMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      {/* Center vertical frond */}
      <path d="M24 21 C22 14, 22 9, 24 5 C26 9, 26 14, 24 21 Z" />
      {/* Upper arched pair */}
      <path d="M24 21 C28 13, 34 9, 39 9 C36 13, 30 17, 24 21 Z" />
      <path d="M24 21 C20 13, 14 9, 9 9 C12 13, 18 17, 24 21 Z" />
      {/* Wide sweeping middle pair */}
      <path d="M24 21 C31 15, 39 16, 43 20 C38 20, 31 20, 24 22 Z" />
      <path d="M24 21 C17 15, 9 16, 5 20 C10 20, 17 20, 24 22 Z" />
      {/* Lower drooping pair */}
      <path d="M24 22 C31 21, 38 24, 41 29 C36 27, 30 24, 24 23 Z" />
      <path d="M24 22 C17 21, 10 24, 7 29 C12 27, 18 24, 24 23 Z" />
      {/* Inner lower fronds */}
      <path d="M24 22 C28 24, 33 27, 35 32 C31 29, 27 26, 24 23 Z" />
      <path d="M24 22 C20 24, 15 27, 13 32 C17 29, 21 26, 24 23 Z" />
      {/* Tapered date-palm trunk */}
      <path d="M22.8 22 L25.2 22 L26.5 42.5 C25 43.2, 23 43.2, 21.5 42.5 Z" />
    </svg>
  );
}
