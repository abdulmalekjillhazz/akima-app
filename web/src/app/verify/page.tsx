"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { Camera } from "@capacitor/camera";
import jsQR from "jsqr";
import { BadgeCheck, Camera as CameraIcon, Loader2, Search, ShieldAlert } from "lucide-react";
import { verifyPassCode, type PassVerificationResponse } from "@/lib/api";
import { useLang } from "@/components/LanguageContext";
import { ApkAssetIcon } from "@/components/ApkAssetIcon";

function extractPassCodeFromQrText(raw: string): string {
  const trimmed = raw.trim();
  const prefix = ["ABSHER:PASS:", "AERODESK:PASS:"].find((value) =>
    trimmed.toUpperCase().startsWith(value)
  );
  if (prefix) {
    return trimmed.slice(prefix.length).trim().toUpperCase();
  }
  return trimmed.toUpperCase();
}

async function decodeQrFromImageSrc(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const maxDim = 900;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);
      const decoded = jsQR(imageData.data, w, h);
      resolve(decoded ? decoded.data : null);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function VerifyPassInner() {
  const searchParams = useSearchParams();
  const { t } = useLang();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const initialCode = searchParams.get("code") || "";
  const [code, setCode] = useState(initialCode);
  const [result, setResult] = useState<PassVerificationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runVerification = useCallback(async (targetCode: string) => {
    const clean = extractPassCodeFromQrText(targetCode);
    if (!clean) return;
    setCode(clean);
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await verifyPassCode(clean);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pass verification failed.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
      void runVerification(initialCode);
    }
  }, [initialCode, runVerification]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runVerification(code);
  };

  const handleQrImageScan = async () => {
    setError(null);
    if (!Capacitor.isNativePlatform()) {
      fileInputRef.current?.click();
      return;
    }

    setScanning(true);
    try {
      const photo = await Camera.takePhoto({
        quality: 90,
        allowEditing: false,
        saveToGallery: false,
      } as never);
      const src =
        photo.webPath || (photo.thumbnail ? `data:image/jpeg;base64,${photo.thumbnail}` : "");
      if (!src) {
        setError(t.verify.qrNoCode);
        return;
      }
      const decoded = await decodeQrFromImageSrc(src);
      if (!decoded) {
        setError(t.verify.qrNoCode);
        return;
      }
      await runVerification(decoded);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.verify.qrNoCode);
    } finally {
      setScanning(false);
    }
  };

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setScanning(true);
    setError(null);
    const objectUrl = URL.createObjectURL(file);
    try {
      const decoded = await decodeQrFromImageSrc(objectUrl);
      if (!decoded) {
        setError(t.verify.qrNoCode);
        return;
      }
      await runVerification(decoded);
    } finally {
      URL.revokeObjectURL(objectUrl);
      setScanning(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#242827]">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]">
            <ApkAssetIcon name="qr_scan.svg" size={20} className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold">{t.verify.title}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.verify.subtitle}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex gap-2">
          <input
            type="text"
            dir="ltr"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder={t.verify.placeholder}
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm uppercase outline-none focus:border-[#0B6E4F] dark:border-white/10 dark:bg-[#1B1F1E]"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B6E4F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            {t.verify.verifyBtn}
          </button>
        </form>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFilePicked}
          className="hidden"
        />

        <button
          type="button"
          disabled={scanning || loading}
          onClick={handleQrImageScan}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#0B6E4F]/25 bg-[#0B6E4F]/10 py-2.5 text-xs font-semibold text-[#0B6E4F] transition hover:bg-[#0B6E4F]/15 disabled:opacity-60 dark:border-[#7DD3AC]/25 dark:bg-[#7DD3AC]/10 dark:text-[#7DD3AC]"
        >
          {scanning ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CameraIcon className="h-4 w-4" />
          )}
          {scanning ? t.verify.scanning : t.verify.scanPhotoBtn}
        </button>

        {result?.pass && (
          <div className="mt-5 rounded-2xl border border-[#0B6E4F]/25 bg-[#0B6E4F]/10 p-4 dark:border-[#7DD3AC]/25 dark:bg-[#7DD3AC]/10">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0B6E4F] dark:text-[#7DD3AC]">
              <BadgeCheck className="h-5 w-5" />
              {result.valid ? t.verify.validBanner : t.verify.unverifiedBanner}
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">{t.verify.holder}</dt>
                <dd className="font-semibold">{result.pass.holderName}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">{t.verify.passCode}</dt>
                <dd dir="ltr" className="font-mono font-semibold">
                  {result.pass.passCode}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">{t.verify.role}</dt>
                <dd className="font-semibold capitalize">{result.pass.role}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">{t.verify.activeServices}</dt>
                <dd className="font-semibold">{result.pass.activeServicesCount}</dd>
              </div>
            </dl>
          </div>
        )}

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#0B6E4F] dark:text-[#7DD3AC]" />
        </div>
      }
    >
      <VerifyPassInner />
    </Suspense>
  );
}
