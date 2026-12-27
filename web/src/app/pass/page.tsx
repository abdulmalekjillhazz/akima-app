"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Copy,
  CreditCard,
  Loader2,
  LogIn,
  QrCode,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { fetchMyPass, type PassSummary } from "@/lib/api";
import { getAuthToken, getStoredUser } from "@/lib/storage";
import { loadEncryptedPassFromVault, saveEncryptedPassToVault } from "@/lib/secureCache";
import { QrPreview } from "@/components/QrPreview";
import { ApkAssetIcon } from "@/components/ApkAssetIcon";
import { useLang } from "@/components/LanguageContext";

export default function PassPage() {
  const { t, isRtl } = useLang();
  const [pass, setPass] = useState<PassSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [fromOfflineVault, setFromOfflineVault] = useState(false);
  const [cardSide, setCardSide] = useState<"back" | "front">("front");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const token = getAuthToken();
    const user = getStoredUser();
    if (!token || !user) {
      setLoading(false);
      return;
    }

    fetchMyPass(token)
      .then(async (res) => {
        setPass(res.pass);
        setFromOfflineVault(false);
        await saveEncryptedPassToVault(user, res.pass);
      })
      .catch(async (err) => {
        const cached = await loadEncryptedPassFromVault(user);
        if (cached) {
          setPass(cached.pass);
          setFromOfflineVault(true);
        } else {
          setError(err instanceof Error ? err.message : "Failed to load pass.");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleCopy = async () => {
    if (!pass) return;
    await navigator.clipboard.writeText(pass.passCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#0B6E4F] dark:text-[#7DD3AC]" />
      </div>
    );
  }

  if (!pass) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-white/10 dark:bg-[#242827]">
        <h1 className="text-lg font-semibold">{t.pass.title}</h1>
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {error || t.pass.authDesc}
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0B6E4F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#09593F]"
        >
          <LogIn className="h-4 w-4" /> {t.nav.signIn}
        </Link>
      </div>
    );
  }

  const qrContent = pass.qrPayload || `ABSHER:PASS:${pass.passCode}`;

  return (
    <div className="mx-auto max-w-lg space-y-4">
      {fromOfflineVault && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/50 dark:text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>{t.pass.offlineFallbackBanner}</span>
        </div>
      )}

      {/* Front / QR Back switcher */}
      <div className="flex rounded-2xl bg-white p-1 shadow-sm dark:bg-[#242827]">
        <button
          type="button"
          onClick={() => setCardSide("front")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
            cardSide === "front"
              ? "bg-[#0B6E4F] text-white"
              : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/5"
          }`}
        >
          <CreditCard className="h-3.5 w-3.5" />
          {t.pass.frontSide}
        </button>
        <button
          type="button"
          onClick={() => setCardSide("back")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
            cardSide === "back"
              ? "bg-[#0B6E4F] text-white"
              : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/5"
          }`}
        >
          <QrCode className="h-3.5 w-3.5" />
          {t.pass.backSide}
        </button>
      </div>

      {cardSide === "front" ? (
        <div className="company-id-card relative overflow-hidden rounded-3xl border border-amber-900/15 p-6 shadow-md dark:border-white/10">
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.07]">
            <Image
              src="/absher/images/ministry_logo.png"
              alt=""
              width={208}
              height={208}
              className="h-52 w-52 object-contain"
            />
          </div>

          <div className="relative z-10 space-y-5">
            <div className="flex items-center justify-between border-b border-amber-900/10 pb-3 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Image
                  src="/absher/images/ministry_logo.png"
                  alt=""
                  width={24}
                  height={24}
                  className="h-6 w-6 object-contain"
                />
                <span className="text-xs font-bold uppercase tracking-wider text-[#0B6E4F] dark:text-[#7DD3AC]">
                  {t.home.companyCardHeader}
                </span>
              </div>
              {pass.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#0B6E4F] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  <BadgeCheck className="h-3.5 w-3.5" /> {t.common.verified}
                </span>
              )}
            </div>

            <div className="flex items-start gap-4">
              <div className="flex flex-col items-center gap-2">
                <div className="flex h-20 w-18 items-center justify-center rounded-xl border border-slate-300/70 bg-sky-100/90 text-[#0B6E4F] shadow-inner dark:border-white/15 dark:bg-[#27312E] dark:text-[#7DD3AC]">
                  <ApkAssetIcon name="person.svg" size={44} className="h-11 w-11" />
                </div>
                <QrPreview value={qrContent} size={68} compact />
              </div>

              <dl className="flex-1 space-y-2 text-xs">
                <div>
                  <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t.home.holderLabel}
                  </dt>
                  <dd className="text-base font-bold text-slate-900 dark:text-white">
                    {pass.holderName}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t.home.idNumberLabel}
                  </dt>
                  <dd
                    dir="ltr"
                    className="font-mono text-sm font-bold text-[#0B6E4F] dark:text-[#7DD3AC]"
                  >
                    {pass.passCode}
                  </dd>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.pass.role}
                    </dt>
                    <dd className="font-semibold capitalize">{pass.role}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.pass.activeRequests}
                    </dt>
                    <dd className="font-semibold">{pass.activeServicesCount}</dd>
                  </div>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t.home.badge}
                  </dt>
                  <dd className="font-semibold text-slate-800 dark:text-slate-200">
                    {t.home.companyNameValue}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-white/10 dark:bg-[#242827]">
          <div className="aero-pattern bg-[#0B6E4F] p-6 text-white dark:bg-[#09593F]">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-100">
                <Image
                  src="/absher/images/ministry_logo.png"
                  alt=""
                  width={20}
                  height={20}
                  className="h-5 w-5 object-contain"
                />
                {t.pass.title}
              </span>
              {pass.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium">
                  <BadgeCheck className="h-3.5 w-3.5" /> {t.common.verified}
                </span>
              )}
            </div>
            <h1 className="mt-2 text-2xl font-bold">{pass.holderName}</h1>
            <p className="mt-0.5 text-xs capitalize text-emerald-100">
              {t.pass.role}: {pass.role} • {t.pass.activeRequests}: {pass.activeServicesCount}
            </p>
          </div>

          <div className="flex flex-col items-center gap-4 p-6">
            <QrPreview value={qrContent} size={210} />

            <div className="w-full rounded-2xl bg-slate-50 p-4 text-center dark:bg-[#171A19]">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t.pass.passCode}
              </div>
              <div className="mt-1 flex items-center justify-center gap-2">
                <span dir="ltr" className="font-mono text-lg font-bold tracking-wider">
                  {pass.passCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-[#242827] dark:text-slate-300"
                  title="Copy pass code"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                {t.pass.issued} {new Date(pass.issuedAt).toLocaleDateString()} •{" "}
                {t.pass.offlineQrNote}
              </p>
            </div>
          </div>
        </div>
      )}

      <Link
        href={`/verify?code=${encodeURIComponent(pass.passCode)}`}
        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0B6E4F] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#09593F]"
      >
        <ShieldCheck className="h-4 w-4" /> {t.pass.testVerify}{" "}
        <ArrowRight className={`h-4 w-4 ${isRtl ? "rotate-180" : ""}`} />
      </Link>
    </div>
  );
}
