import React from "react";
import { PalmMark } from "./PalmMark";

/**
 * Single centralized branding configuration for Header, Login, Splash, Loader, and Watermarks.
 * Shared brand assets for headers, splash screens, loaders, and card watermarks.
 */
export const BRAND_CONFIG = {
  nameEn: "Absher",
  nameAr: "أبشر",
  primaryLogoSrc: "/absher/images/absher_logo.png" as string | null,
  secondaryLogoSrc: "/absher/images/ministry_logo.png" as string | null,
};

/** Original geometric vertical-bar emblem placeholder (left slot, splash & loader) */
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

/** Original circular watermark placeholder (for ID/License cards, swappable via BRAND_CONFIG) */
export function BrandSealWatermark({ className }: { className?: string }) {
  if (BRAND_CONFIG.secondaryLogoSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={BRAND_CONFIG.secondaryLogoSrc}
        alt=""
        aria-hidden="true"
        className={`${className} object-contain opacity-25 dark:brightness-0 dark:invert`}
      />
    );
  }
  return <PalmMark className={className} />;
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
  lightOnDarkBackground = false,
}: {
  variant?: "header" | "login";
  brandName?: string;
  lightOnDarkBackground?: boolean;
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
      <BrandMarkIcon
        className={primarySize}
        brandName={brandName}
        lightOnDarkBackground={lightOnDarkBackground}
      />

      {BRAND_CONFIG.secondaryLogoSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={BRAND_CONFIG.secondaryLogoSrc}
          alt={`${brandName} seal`}
          className={`${sealSize} object-contain ${
            lightOnDarkBackground
              ? "brightness-0 invert"
              : "dark:brightness-0 dark:invert"
          }`}
        />
      ) : (
        <PlaceholderSealSvg className={sealSize} />
      )}
    </div>
  );
}
