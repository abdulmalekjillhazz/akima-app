import React from "react";

/**
 * Single centralized branding configuration for Header, Login, Splash, Loader, and Watermarks.
 * Uses only the geometric Absher vertical-bars mark (no palm tree emblem anywhere).
 */
export const BRAND_CONFIG = {
  nameEn: "Absher",
  nameAr: "أبشر",
  primaryLogoSrc: "/absher/images/absher_logo.png" as string | null,
  secondaryLogoSrc: null as string | null,
};

/** Geometric vertical-bar emblem (header, login, splash & loader) */
export function BrandMarkIcon({
  className = "h-12 w-10",
  style,
  brandName = BRAND_CONFIG.nameEn,
  lightOnDarkBackground = false,
  preserveOriginalColor = false,
}: {
  className?: string;
  style?: React.CSSProperties;
  brandName?: string;
  lightOnDarkBackground?: boolean;
  preserveOriginalColor?: boolean;
}) {
  if (BRAND_CONFIG.primaryLogoSrc) {
    const filterClass = preserveOriginalColor
      ? ""
      : lightOnDarkBackground
        ? "brightness-0 invert"
        : "dark:brightness-0 dark:invert";
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={BRAND_CONFIG.primaryLogoSrc}
        alt={brandName}
        style={style}
        className={`${className} object-contain ${filterClass}`}
      />
    );
  }
  return (
    <svg
      viewBox="0 0 40 48"
      fill="currentColor"
      aria-hidden="true"
      style={style}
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

/** Subtle geometric Absher bars watermark for ID/License cards (no palm tree) */
export function BrandSealWatermark({ className }: { className?: string }) {
  return (
    <BrandMarkIcon
      className={`${className ?? ""} opacity-20`}
      lightOnDarkBackground
    />
  );
}

export function BrandHeaderLogos({
  variant = "header",
  brandName = BRAND_CONFIG.nameEn,
  lightOnDarkBackground = false,
}: {
  variant?: "header" | "login";
  brandName?: string;
  lightOnDarkBackground?: boolean;
}) {
  const isLogin = variant === "login";
  const primarySize = isLogin ? "h-[62px] w-auto" : "h-8 w-auto";

  return (
    <div
      className={`flex items-center justify-center ${
        isLogin ? "h-[68px]" : ""
      }`}
    >
      <BrandMarkIcon
        className={primarySize}
        brandName={brandName}
        lightOnDarkBackground={lightOnDarkBackground}
      />
    </div>
  );
}
