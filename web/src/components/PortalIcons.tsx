import React from "react";

export interface IconProps {
  className?: string;
  strokeWidth?: number;
}

/**
 * 1. Bottom Nav — Solid House with crisp door notch (matches screenshot tab 1)
 */
export function NavHomeIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path
        fillRule="evenodd"
        d="M12 3.1 3.2 10.2a.8.8 0 0 0-.2.6V20a1 1 0 0 0 1 1h15.6a1 1 0 0 0 1-1v-9.2a.8.8 0 0 0-.2-.6L12 3.1ZM10 21v-5.5a2 2 0 0 1 4 0V21h-4Z"
      />
    </svg>
  );
}

/**
 * 2. Bottom Nav — Solid single person bust (matches screenshot tab 2 "Services")
 */
export function NavServicesIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <circle cx="12" cy="7.5" r="3.8" />
      <path d="M5.2 20.4c0-3.2 3-5.3 6.8-5.3s6.8 2.1 6.8 5.3a.6.6 0 0 1-.6.6H5.8a.6.6 0 0 1-.6-.6Z" />
    </svg>
  );
}

/**
 * 3. Bottom Nav — Family group silhouette (standing left adult + back-right adult + front-right child)
 */
export function NavFamilyIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      {/* Left standing adult (flared robe/coat + legs) */}
      <circle cx="8.7" cy="5.4" r="2.45" />
      <path d="M8.7 8.9c-2 0-3.3 1.2-4 3.9l-.5 2a.9.9 0 0 0 .9 1.1h1.2v4.3a.8.8 0 0 0 .8.8h3.2a.8.8 0 0 0 .8-.8v-4.3h1.2a.9.9 0 0 0 .9-1.1l-.5-2c-.7-2.7-2-3.9-4-3.9Z" />
      {/* Right adult behind */}
      <circle cx="15" cy="5.4" r="2.35" />
      <path d="M13.5 9.3c.5-.2 1-.3 1.5-.3 1.3 0 2.4.5 3.1 1.4a2.8 2.8 0 0 0-2.6 2.7v7.1a.8.8 0 0 1-1.6 0v-7.1c0-1.3-.2-2.6-.4-3.8Z" />
      {/* Front-right child */}
      <circle cx="18.3" cy="11.4" r="1.7" />
      <path
        d="M17.2 14.3c1.6.1 2.7 1.3 2.7 3.3v2.7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 4. Bottom Nav — Workers group silhouette (front solid torso worker + 2 back outlined-shoulder workers)
 */
export function NavWorkersIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      {/* Back-left worker */}
      <circle cx="7.4" cy="5.6" r="2.3" />
      <path
        d="M8.6 9.6H5.9a2.1 2.1 0 0 0-2.1 2.1v3.7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Back-right worker */}
      <circle cx="16.6" cy="5.6" r="2.3" />
      <path
        d="M15.4 9.6h2.7a2.1 2.1 0 0 1 2.1 2.1v3.7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Front-center worker */}
      <circle cx="12" cy="9.2" r="2.45" />
      <rect x="6.7" y="13" width="10.6" height="7.4" rx="2.1" />
    </svg>
  );
}

/**
 * 5. Bottom Nav — Solid 2x2 rounded 4-square grid (matches screenshot tab 5 "Other")
 */
export function NavOtherIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <rect x="3.5" y="3.5" width="7.2" height="7.2" rx="1.6" />
      <rect x="13.3" y="3.5" width="7.2" height="7.2" rx="1.6" />
      <rect x="3.5" y="13.3" width="7.2" height="7.2" rx="1.6" />
      <rect x="13.3" y="13.3" width="7.2" height="7.2" rx="1.6" />
    </svg>
  );
}

/**
 * Quick Access #1 — Front car outline with headlights & wheels (matches "My Vehicles")
 */
export function FleetCarIcon({ className = "h-10 w-10" }: IconProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M7.5 16.5 9.8 10a2.5 2.5 0 0 1 2.4-1.7h11.6a2.5 2.5 0 0 1 2.4 1.7l2.3 6.5" />
      <rect x="5" y="16.5" width="26" height="9" rx="2.5" />
      <path d="M8.5 25.5v2.2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-2.2" />
      <path d="M23.5 25.5v2.2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-2.2" />
      <circle cx="10.2" cy="21" r="1.6" />
      <circle cx="25.8" cy="21" r="1.6" />
      <path d="M15.5 21h5" />
      <path d="M4.2 14.5 6.5 15.5" />
      <path d="M31.8 14.5 29.5 15.5" />
    </svg>
  );
}

/**
 * Quick Access #3 — 3-panel folded map with pin on top-left corner (matches travel tile)
 */
export function TravelFoldMapIcon({ className = "h-10 w-10" }: IconProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {/* Folded 3-panel map */}
      <path d="M6 15.5v13l7.5-3.2 9 3.2 7.5-3.2v-13l-7.5 3.2-9-3.2" />
      <path d="M13.5 12.3v13" />
      <path d="M22.5 15.5v13" />
      {/* Location teardrop pin on top-left */}
      <path d="M12.5 13.5c0-3.2 4-7 4-10.2a4 4 0 0 0-8 0c0 3.2 4 7 4 10.2Z" fill="white" className="dark:fill-[#242827]" />
      <circle cx="12.5" cy="9" r="1.3" />
    </svg>
  );
}

/**
 * Quick Access #4 — Car front + overlapping checklist report sheet (matches "Report Minor Accident")
 */
export function IncidentReportIcon({ className = "h-10 w-10" }: IconProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {/* Left front car section */}
      <path d="M18 10.5H10a2.2 2.2 0 0 0-2.1 1.5L6 17" />
      <path d="M18 24.5H5.5a1.5 1.5 0 0 1-1.5-1.5v-4.5a1.8 1.8 0 0 1 1.8-1.8H18" />
      <path d="M6.5 24.5v2.3a.8.8 0 0 0 .8.8h2.2a.8.8 0 0 0 .8-.8v-2.3" />
      <circle cx="9" cy="20.5" r="1.4" />
      {/* Right overlapping report document */}
      <rect x="18" y="8" width="12.5" height="19.5" rx="2" fill="white" className="dark:fill-[#242827]" />
      <path d="M21.5 13h5.5" />
      <path d="M21.5 17.5h5.5" />
      <path d="M21.5 22h3.5" />
    </svg>
  );
}

/**
 * Quick Access #5 — Vertical ticket/violations board + striped traffic cone (matches "Traffic Violations")
 */
export function TrafficNoticeIcon({ className = "h-10 w-10" }: IconProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {/* Violations board */}
      <rect x="6" y="7" width="15" height="22" rx="1.8" />
      <path d="M10 12h7" />
      <path d="M10 16.5h7" />
      <path d="M10 21h5" />
      <path d="M10 25h4" />
      {/* Traffic cone right */}
      <path d="M23.5 29h8.5" />
      <path d="M25 29 27.1 17.2a.8.8 0 0 1 1.5 0L30.8 29" />
      <path d="M26 23.8h3.7" />
      <path d="M26.5 20.5h2.6" />
    </svg>
  );
}

/**
 * Quick Access #6 — Clean side-profile tool / equipment permit icon matching bottom card
 */
export function PermitsCarryIcon({ className = "h-10 w-10" }: IconProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M6 12.5h22v4.8h-4.5c-.8 0-1.4.6-1.5 1.4l-.8 3.1a1.5 1.5 0 0 1-1.5 1.1H16l-.9 5.5a1.5 1.5 0 0 1-1.5 1.2H8.8a1.2 1.2 0 0 1-1.2-1.4l1.4-7.2H6v-8.5Z" />
      <path d="M10 12.5v-2h14" />
      <path d="M15.5 17.3h2.8v2.5h-2.8z" />
    </svg>
  );
}

/**
 * Floating Support/Chat Bubble + Sparkle Star icon matching bottom-right FAB
 */
export function SolidInfoBadge({ className = "h-9 w-9" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="10.5" fill="#4B8FD9" />
      <circle cx="12" cy="7.8" r="1.25" fill="#FFFFFF" />
      <path
        d="M12 11.4v5.3"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ChatSparkleIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M14 4H6a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h2l3.5 3 1.5-3h5a3 3 0 0 0 3-3v-3" />
      <path d="M7.5 9.5h6" />
      <path d="M7.5 13h4" />
      {/* Sparkle star top-right */}
      <path d="M19 2v4" />
      <path d="M17 4h4" />
    </svg>
  );
}
