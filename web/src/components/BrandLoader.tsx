import React from "react";
import { BrandMarkIcon } from "./BrandMark";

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
        <BrandMarkIcon
          className={
            footerBrand && fullScreen
              ? "h-20 w-auto"
              : "h-14 w-12 animate-pulse"
          }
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
