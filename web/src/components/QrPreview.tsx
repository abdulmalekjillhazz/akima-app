"use client";

import React, { useEffect, useState } from "react";
import { Loader2, QrCode } from "lucide-react";
import { fetchGlobalQrAsset, fetchGlobalQrBlob } from "@/lib/api";
import { getAuthToken } from "@/lib/storage";

export function QrPreview({
  value,
  size = 210,
  compact = false,
  revision,
}: {
  value: string;
  size?: number;
  compact?: boolean;
  showBrandCenter?: boolean;
  revision?: string;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    const token = getAuthToken();

    if (!token) {
      setSrc(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setSrc(null);

    fetchGlobalQrAsset(token)
      .then(async (res) => {
        if (!active) return;
        if (!res.asset) {
          setSrc(null);
          return;
        }
        const blob = await fetchGlobalQrBlob(token);
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => {
        if (active) setSrc(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [revision]);

  if (loading) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex items-center justify-center bg-white text-slate-400 ${
          compact ? "rounded-[2px]" : "rounded-2xl shadow-sm"
        }`}
      >
        <Loader2 className={compact ? "h-3.5 w-3.5 animate-spin" : "h-6 w-6 animate-spin"} />
      </div>
    );
  }

  if (!src) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex flex-col items-center justify-center gap-1 bg-slate-100 text-slate-400 dark:bg-[#191919] dark:text-slate-500 ${
          compact ? "rounded-[2px]" : "rounded-2xl border border-dashed border-slate-300 dark:border-white/15"
        }`}
      >
        <QrCode className={compact ? "h-4 w-4" : "h-10 w-10 opacity-70"} />
        {!compact && <span className="text-xs font-medium">No QR uploaded</span>}
      </div>
    );
  }

  return (
    <div
      className={
        compact
          ? "inline-flex items-center justify-center overflow-hidden rounded-[2px] bg-white p-[1px]"
          : "inline-flex items-center justify-center overflow-hidden rounded-2xl bg-white p-3 shadow-md"
      }
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`QR Code for ${value}`}
        style={{ width: size, height: size }}
        className="block object-contain"
      />
    </div>
  );
}
