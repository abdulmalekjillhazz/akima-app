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
    QRCode.toDataURL(value, {
      width: size,
      margin: 2,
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
  }, [value, size, showBrandCenter]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded-2xl bg-slate-100 text-xs text-slate-400"
      >
        Generating QR...
      </div>
    );
  }

  if (showBrandCenter) {
    return (
      <div className="relative inline-flex items-center justify-center rounded-2xl bg-white p-3 shadow-md">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={dataUrl}
          alt={`QR Code for ${value}`}
          width={size}
          height={size}
          className="block"
        />
        <div className="pointer-events-none absolute flex h-12 w-12 items-center justify-center rounded-lg bg-white p-1.5">
          <BrandMarkIcon className="h-9 w-auto" preserveOriginalColor />
        </div>
      </div>
    );
  }

  return (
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
