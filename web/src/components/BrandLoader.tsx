import React from "react";

function absherBarPath(x: number, y: number, w: number, h: number, r = 13): string {
  return `M ${x + r},${y} H ${x + w} V ${y + h - r} Q ${x + w},${y + h} ${x + w - r},${y + h} H ${x} V ${y + r} Q ${x},${y} ${x + r},${y} Z`;
}

function AnimatedAbsherMark({ className = "h-16 w-auto" }: { className?: string }) {
  return (
    <svg
      viewBox="0 -16 396 636"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      {/* Column 1: Leftmost tall bar (collapses out during ||| -> ... phase) */}
      <g className="absher-outer-col" style={{ animationDelay: "0ms" }}>
        <path d={absherBarPath(1, 186, 46, 418)} />
      </g>

      {/* Column 2: Dot + inner bar */}
      <g>
        <circle
          cx="93"
          cy="139"
          r="23"
          className="absher-inner-dot"
          style={{ animationDelay: "0ms" }}
        />
        <path
          d={absherBarPath(70, 186, 46, 325)}
          className="absher-inner-bar"
          style={{ animationDelay: "0ms" }}
        />
      </g>

      {/* Column 3: Dot + inner bar */}
      <g>
        <circle
          cx="162.5"
          cy="139"
          r="23"
          className="absher-inner-dot"
          style={{ animationDelay: "70ms" }}
        />
        <path
          d={absherBarPath(140, 186, 46, 325)}
          className="absher-inner-bar"
          style={{ animationDelay: "70ms" }}
        />
      </g>

      {/* Column 4: Dot + inner bar */}
      <g>
        <circle
          cx="232.5"
          cy="139"
          r="23"
          className="absher-inner-dot"
          style={{ animationDelay: "140ms" }}
        />
        <path
          d={absherBarPath(210, 186, 46, 325)}
          className="absher-inner-bar"
          style={{ animationDelay: "140ms" }}
        />
      </g>

      {/* Column 5: Taller bar + bottom dot (collapses out during ||| -> ... phase) */}
      <g className="absher-outer-col" style={{ animationDelay: "60ms" }}>
        <path d={absherBarPath(279, 116, 46, 395)} />
        <circle cx="302" cy="557.5" r="23" />
      </g>

      {/* Column 6: Curved top cap + tallest bar (collapses out during ||| -> ... phase) */}
      <g className="absher-outer-col" style={{ animationDelay: "120ms" }}>
        <path d="M 349,46 V 32 Q 349,6 395,6 V 46 Z" />
        <path d={absherBarPath(349, 70, 46, 441)} />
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
        <AnimatedAbsherMark
          className={footerBrand && fullScreen ? "h-24 w-auto" : "h-16 w-auto"}
        />
        {label ? (
          <span className="font-ui-oblique text-[13px] font-medium tracking-wide text-slate-600 dark:text-slate-200">
            {label}
          </span>
        ) : null}
      </div>
      {footerBrand && fullScreen ? (
        <span className="absolute bottom-12 text-[13px] font-medium tracking-[0.14em] uppercase text-slate-500 dark:text-slate-300">
          {footerBrand}
        </span>
      ) : null}
    </div>
  );
}
