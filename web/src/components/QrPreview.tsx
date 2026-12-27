"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";

export function QrPreview({
  value,
  size = 210,
  compact = false,
}: {
  value: string;
  size?: number;
  compact?: boolean;
}) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size,
      margin: 2,
      color: {
        dark: "#064e3b",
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
  }, [value, size]);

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
