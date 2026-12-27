import React from "react";
import { PalmMark } from "./PalmMark";

/**
 * Single centralized branding configuration for Header, Login, and Portal titles.
 * Keep null during development/testing to show clean original geometric placeholder marks.
 * Later, place your authorized assets inside `web/public/brand/` and set their paths below.
 */
export const BRAND_CONFIG = {
  nameEn: "Abdul",
  nameAr: "عبدول",
  primaryLogoSrc: null as string | null,
  secondaryLogoSrc: null as string | null,
};

/** Original geometric vertical-bar emblem placeholder (left slot) */
function PlaceholderWordmarkSvg({ className }: { className?: string }) {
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

/** Original circular company seal placeholder using PalmMark (right slot) */
function PlaceholderSealSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="24"
        cy="24"
        r="21"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeDasharray="3 2"
      />
      <circle
        cx="24"
        cy="24"
        r="16.5"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity="0.7"
      />
      <g transform="translate(12, 11) scale(0.5)">
        <PalmMark className="h-12 w-12 text-current" />
      </g>
    </svg>
  );
}

export function BrandHeaderLogos({
  variant = "header",
  brandName = BRAND_CONFIG.nameEn,
}: {
  variant?: "header" | "login";
  brandName?: string;
}) {
  const isLogin = variant === "login";
  const primarySize = isLogin ? "h-[62px] w-auto" : "h-8 w-auto";
  const sealSize = isLogin ? "h-[60px] w-[60px]" : "h-7 w-7";

  return (
    <div
      className={`flex items-center justify-center ${
        isLogin ? "h-[68px] gap-5" : "gap-2.5"
      }`}
    >
      {BRAND_CONFIG.primaryLogoSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={BRAND_CONFIG.primaryLogoSrc}
          alt={brandName}
          className={`${primarySize} object-contain ${
            isLogin ? "" : "dark:brightness-0 dark:invert"
          }`}
        />
      ) : (
        <PlaceholderWordmarkSvg className={primarySize} />
      )}

      {BRAND_CONFIG.secondaryLogoSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={BRAND_CONFIG.secondaryLogoSrc}
          alt={`${brandName} seal`}
          className={`${sealSize} object-contain ${
            isLogin ? "" : "dark:brightness-0 dark:invert"
          }`}
        />
      ) : (
        <PlaceholderSealSvg className={sealSize} />
      )}
    </div>
  );
}
