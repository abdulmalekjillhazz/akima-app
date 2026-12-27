"use client";

import { useEffect, useState } from "react";
import { Image as ImageIcon, Loader2 } from "lucide-react";
import { fetchProtectedAsset } from "@/lib/api";

interface ProtectedAssetImageProps {
  token: string;
  assetId: string;
  revision?: string;
  alt: string;
  unavailableText: string;
  className?: string;
}

export function ProtectedAssetImage({
  token,
  assetId,
  revision,
  alt,
  unavailableText,
  className = "",
}: ProtectedAssetImageProps) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    setSrc(null);
    setFailed(false);

    fetchProtectedAsset(token, assetId)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [token, assetId, revision]);

  if (src) {
    return <img src={src} alt={alt} className={className} />;
  }

  return (
    <div
      className={`flex items-center justify-center bg-slate-100 text-slate-400 dark:bg-[#171A19] dark:text-slate-500 ${className}`}
      role="img"
      aria-label={failed ? unavailableText : alt}
    >
      {failed ? (
        <span className="flex items-center gap-1.5 px-3 text-center text-xs">
          <ImageIcon className="h-4 w-4 shrink-0" />
          {unavailableText}
        </span>
      ) : (
        <Loader2 className="h-5 w-5 animate-spin" />
      )}
    </div>
  );
}
