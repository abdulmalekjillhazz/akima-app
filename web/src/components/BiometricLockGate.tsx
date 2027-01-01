"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Fingerprint, Lock, LogOut, ShieldCheck } from "lucide-react";
import { checkBiometricAvailability, promptNativeBiometric } from "@/lib/native";
import { useLang } from "./LanguageContext";

export function BiometricLockGate({
  locked,
  appActive = true,
  userName,
  onUnlock,
  onUsePasswordInstead,
  onPromptStateChange,
}: {
  locked: boolean;
  appActive?: boolean;
  userName: string;
  onUnlock: () => void;
  onUsePasswordInstead: () => void;
  onPromptStateChange?: (active: boolean) => void;
}) {
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isNative, setIsNative] = useState(false);

  const onUnlockRef = useRef(onUnlock);
  const onPromptStateChangeRef = useRef(onPromptStateChange);
  const inFlightRef = useRef(false);
  const autoAttemptedRef = useRef(false);

  useEffect(() => {
    onUnlockRef.current = onUnlock;
  }, [onUnlock]);

  useEffect(() => {
    onPromptStateChangeRef.current = onPromptStateChange;
  }, [onPromptStateChange]);

  const handleUnlockAttempt = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setBusy(true);
    setError(null);

    try {
      const avail = await checkBiometricAvailability();
      setIsNative(avail.isNative);

      if (!avail.isNative) {
        onUnlockRef.current();
        return;
      }

      if (!avail.isAvailable) {
        setError(avail.reason || "Biometrics not enrolled on this device.");
        return;
      }

      onPromptStateChangeRef.current?.(true);
      const res = await promptNativeBiometric();
      onPromptStateChangeRef.current?.(false);

      if (res.ok) {
        onUnlockRef.current();
      } else {
        setError(res.error || "Biometric verification failed.");
      }
    } finally {
      onPromptStateChangeRef.current?.(false);
      inFlightRef.current = false;
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!locked) {
      autoAttemptedRef.current = false;
      setError(null);
      return;
    }

    if (!appActive) {
      return;
    }

    if (autoAttemptedRef.current || inFlightRef.current) {
      return;
    }

    autoAttemptedRef.current = true;
    setError(null);
    void checkBiometricAvailability().then((a) => {
      setIsNative(a.isNative);
      if (a.isNative && a.isAvailable) {
        void handleUnlockAttempt();
      }
    });
  }, [locked, appActive, handleUnlockAttempt]);

  if (!locked) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-5 text-white backdrop-blur-md">
      <div className="w-full max-w-sm rounded-3xl border border-slate-800 bg-slate-900 p-6 text-center shadow-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
          {isNative ? <Fingerprint className="h-9 w-9" /> : <Lock className="h-8 w-8" />}
        </div>

        <h2 className="mt-4 text-lg font-bold">{t.lock.title}</h2>
        <p className="mt-1 text-xs text-slate-400">
          {t.lock.signedInAs}{" "}
          <span className="font-semibold text-slate-200">{userName}</span>
        </p>
        <p className="mt-2 text-xs leading-relaxed text-slate-400">
          {isNative ? t.lock.nativePrompt : t.lock.webPrompt}
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-800/70 bg-rose-950/60 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={handleUnlockAttempt}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
          >
            {isNative ? <Fingerprint className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
            {busy ? t.lock.verifying : isNative ? t.lock.unlockNative : t.lock.unlockWeb}
          </button>

          <button
            type="button"
            onClick={onUsePasswordInstead}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 py-2.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            <LogOut className="h-3.5 w-3.5" /> {t.lock.usePassword}
          </button>
        </div>
      </div>
    </div>
  );
}
