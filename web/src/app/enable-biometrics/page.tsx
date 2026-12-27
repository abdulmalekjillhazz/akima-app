"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import { updateBiometricPreference } from "@/lib/api";
import { checkBiometricAvailability, promptNativeBiometric } from "@/lib/native";
import { getAuthToken, updateStoredUser } from "@/lib/storage";
import { useLang } from "@/components/LanguageContext";
import { ApkAssetIcon } from "@/components/ApkAssetIcon";

export default function EnableBiometricsPage() {
  const router = useRouter();
  const { t } = useLang();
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
    <div className="mx-auto max-w-md overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-white/10 dark:bg-[#242827]">
      <div className="aero-pattern bg-[#0B6E4F] p-8 text-center text-white dark:bg-[#09593F]">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15">
          <ApkAssetIcon name="fingerprint.svg" size={36} className="h-9 w-9" />
        </div>
        <h1 className="mt-4 text-xl font-bold">{t.biometricSetup.title}</h1>
        <p className="mt-2 text-xs leading-relaxed text-emerald-100">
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
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0B6E4F] py-3 text-sm font-semibold text-white transition hover:bg-[#09593F] disabled:opacity-60"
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
          className="w-full rounded-2xl border border-slate-200 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
        >
          {t.biometricSetup.enableLater}
        </button>
      </div>
    </div>
  );
}
