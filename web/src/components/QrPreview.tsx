"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BrandMarkIcon } from "./BrandMark";

export function QrPreview({
  value,
  size = 210,
  compact = false,
  showBrandCenter = false,
}: {
  value: string;
  size?: number;
  compact?: boolean;
  showBrandCenter?: boolean;
}) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    // Render crisp high-DPI canvas internally even when displayed at small card sizes
    const renderWidth = Math.max(size * 3, 192);
    QRCode.toDataURL(value, {
      width: renderWidth,
      margin: compact ? 1 : 2,
      errorCorrectionLevel: showBrandCenter ? "H" : "M",
      color: {
        dark: showBrandCenter ? "#111111" : "#064e3b",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [value, size, compact, showBrandCenter]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded-lg bg-slate-100 text-[9px] text-slate-400"
      >
        ...
      </div>
    );
  }

  if (showBrandCenter) {
    const badgeSize = Math.max(10, Math.round(size * 0.28));
    const logoHeight = Math.max(7, Math.round(badgeSize * 0.72));
    const badgePad = compact ? 1 : Math.max(3, Math.round(badgeSize * 0.12));

    return (
      <div
        className={
          compact
            ? "relative inline-flex items-center justify-center rounded-[2px] bg-white p-[1px]"
            : "relative inline-flex items-center justify-center rounded-2xl bg-white p-3 shadow-md"
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={dataUrl}
          alt={`QR Code for ${value}`}
          style={{ width: size, height: size }}
          className="block"
        />
        <div
          style={{ width: badgeSize, height: badgeSize, padding: badgePad }}
          className={`pointer-events-none absolute flex items-center justify-center bg-white ${
            compact ? "rounded-[2px]" : "rounded-lg"
          }`}
        >
          <BrandMarkIcon
            className=""
            style={{ height: logoHeight, width: "auto" }}
            preserveOriginalColor
          />
        </div>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={dataUrl}
      alt={`QR Code for ${value}`}
      width={size}
      height={size}
      className={
        compact
          ? "rounded-lg border border-slate-200 bg-white p-0.5 shadow-xs"
          : "rounded-2xl border border-slate-200 bg-white p-2 shadow-sm"
      }
    />
  );
}
