"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { updateBiometricPreference } from "@/lib/api";
import { checkBiometricAvailability, promptNativeBiometric } from "@/lib/native";
import { getAuthToken, updateStoredUser } from "@/lib/storage";
import { useLang } from "@/components/LanguageContext";
import { ApkAssetIcon } from "@/components/ApkAssetIcon";

export default function EnableBiometricsPage() {
  const router = useRouter();
  const { t, isRtl } = useLang();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEnable = async () => {
    const token = getAuthToken();
    if (!token) {
      router.push("/login");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const avail = await checkBiometricAvailability();
      if (avail.isNative && avail.isAvailable) {
        const res = await promptNativeBiometric();
        if (!res.ok) {
          setError(res.error || "Biometric check cancelled. You can enable later.");
          setSaving(false);
          return;
        }
      }

      const updated = await updateBiometricPreference(token, true);
      updateStoredUser(updated.user);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not enable biometric lock.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-5 pb-8" dir={isRtl ? "rtl" : "ltr"}>
      <div className="sticky top-0 z-20 -mx-4 -mt-5 flex items-center gap-3 bg-[#F4F6F8] px-4 py-3.5 dark:bg-[#191919]">
        <Link
          href="/other#settings"
          aria-label={t.login.back}
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#00653B] hover:bg-black/5 dark:text-[#B3E2CA] dark:hover:bg-white/10"
        >
          <ArrowLeft className={`h-5 w-5 ${isRtl ? "rotate-180" : ""}`} />
        </Link>
        <h1 className="font-ui-oblique text-[18px] font-bold text-slate-900 dark:text-white">
          {t.other.biometricsTitle}
        </h1>
      </div>

      <div className="overflow-hidden rounded-[20px] bg-white shadow-sm dark:bg-[#313235]">
        <div className="relative overflow-hidden bg-[#00653B] p-8 text-center text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/absher/images/header_pattern.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 h-44 w-48 select-none object-cover object-left-top opacity-[0.14] brightness-0 invert"
          />
          <div className="relative z-10 mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15">
            <ApkAssetIcon name="fingerprint.svg" size={38} className="h-9 w-9 text-[#B3E2CA]" />
          </div>
          <h2 className="relative z-10 mt-4 text-xl font-extrabold">{t.biometricSetup.title}</h2>
          <p className="font-ui-oblique relative z-10 mt-2 text-xs leading-relaxed text-emerald-100">
            {t.biometricSetup.subtitle}
          </p>
        </div>

        <div className="space-y-3 p-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={handleEnable}
            className="font-ui-oblique flex h-[50px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#00653B] text-sm font-bold text-white transition hover:bg-[#005230] disabled:opacity-60 dark:bg-[#B3E2CA] dark:text-[#003820] dark:hover:bg-[#9FD8BC]"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            {saving ? t.biometricSetup.saving : t.biometricSetup.enableNow}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => router.push("/")}
            className="font-ui-oblique flex h-[48px] w-full items-center justify-center rounded-[14px] border border-[#00653B] bg-transparent text-sm font-semibold text-[#00653B] transition hover:bg-[#00653B]/10 dark:border-[#B3E2CA] dark:text-[#B3E2CA] dark:hover:bg-white/5"
          >
            {t.biometricSetup.enableLater}
          </button>
        </div>
      </div>
    </div>
  );
}
