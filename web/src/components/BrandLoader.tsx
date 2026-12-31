import React from "react";
import { BrandMarkIcon } from "./BrandMark";

function absherBarPath(x: number, y: number, w: number, h: number, r = 13): string {
  return `M ${x + r},${y} H ${x + w} V ${y + h - r} Q ${x + w},${y + h} ${x + w - r},${y + h} H ${x} V ${y + r} Q ${x},${y} ${x + r},${y} Z`;
}

function AnimatedAbsherMark({ className = "h-16 w-auto" }: { className?: string }) {
  return (
    <svg
      viewBox="0 -10 396 620"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      {/* Dropped Col 1: Leftmost tall bar */}
      <g className="absher-drop-bar-1">
        <path d={absherBarPath(1, 186, 46, 418)} />
      </g>

      {/* Kept Left (Col 2): Dot + bar -> slides to x=99 */}
      <g className="absher-col-left">
        <circle cx="93" cy="139" r="23" className="absher-dot-left" />
        <rect x="70" y="186" width="46" height="325" rx="23" className="absher-bar-left" />
      </g>

      {/* Kept Mid (Col 3): Dot + bar -> slides to x=175 */}
      <g className="absher-col-mid">
        <circle cx="163" cy="139" r="23" className="absher-dot-mid" />
        <rect x="140" y="186" width="46" height="325" rx="23" className="absher-bar-mid" />
      </g>

      {/* Dropped Col 4: Dot + bar */}
      <g className="absher-drop-bar-4">
        <circle cx="233" cy="139" r="23" />
        <path d={absherBarPath(210, 186, 46, 325)} />
      </g>

      {/* Dropped Col 5: Taller bar + bottom dot */}
      <g className="absher-drop-bar-5">
        <path d={absherBarPath(279, 116, 46, 395)} />
        <circle cx="302" cy="557.5" r="23" />
      </g>

      {/* Kept Right (Col 6): Curved cap + tall bar -> slides to x=251 */}
      <g className="absher-col-right">
        <path
          d="M 349,46 V 32 Q 349,6 395,6 V 46 Z"
          className="absher-keep-cap"
        />
        <rect x="349" y="70" width="46" height="441" rx="23" className="absher-bar-right" />
      </g>
    </svg>
  );
}

export function BrandLoader({
  label = "Loading Information",
  fullScreen = false,
  footerBrand,
}: {
  label?: string;
  fullScreen?: boolean;
  footerBrand?: string;
}) {
  const isSplash = Boolean(footerBrand && fullScreen);

  return (
    <div
      role="status"
      className={
        fullScreen
          ? "fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F4F6F8] text-[#00653B] dark:bg-[#191919] dark:text-white"
          : "flex min-h-[42vh] flex-col items-center justify-center gap-3 text-[#00653B] dark:text-white"
      }
    >
      <div className="flex flex-col items-center gap-3.5">
        {isSplash ? (
          <BrandMarkIcon className="h-20 w-auto" />
        ) : (
          <AnimatedAbsherMark className="h-16 w-auto" />
        )}
        {label ? (
          <span className="font-ui-oblique text-[13px] font-medium tracking-wide text-slate-600 dark:text-slate-200">
            {label}
          </span>
        ) : null}
      </div>
      {isSplash ? (
        <span className="absolute bottom-12 text-[13px] font-medium tracking-[0.14em] uppercase text-slate-500 dark:text-slate-300">
          {footerBrand}
        </span>
      ) : null}
    </div>
  );
}
