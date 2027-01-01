"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Loader2,
  Shield,
  Star,
  UserRound,
  X,
} from "lucide-react";
import { BrandSealWatermark } from "@/components/BrandMark";
import { SolidInfoBadge } from "@/components/PortalIcons";
import {
  fetchCurrentUser,
  fetchMyAssets,
  type AeroUser,
  type UserAssetItem,
} from "@/lib/api";
import {
  AUTH_CHANGE_EVENT,
  getAuthToken,
  getStoredUser,
  updateStoredUser,
} from "@/lib/storage";
import { useLang } from "@/components/LanguageContext";
import { ProtectedAssetImage } from "@/components/ProtectedAssetImage";
import { ResidentIdCard } from "@/components/ResidentIdCard";
import { ApkAssetIcon } from "@/components/ApkAssetIcon";
import { isDocumentExpired } from "@/lib/dateUtils";

export default function HomePage() {
  const { t } = useLang();
  const [user, setUser] = useState<AeroUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [assets, setAssets] = useState<UserAssetItem[]>([]);
  const [assetsError, setAssetsError] = useState<string | null>(null);
  const [assetsLoading, setAssetsLoading] = useState(true);
  const [showUpdateNotice, setShowUpdateNotice] = useState(true);
  const [surveyOpen, setSurveyOpen] = useState(false);
  const [surveyRating, setSurveyRating] = useState(5);
  const [surveyNotes, setSurveyNotes] = useState("");
  const [surveyDone, setSurveyDone] = useState(false);
  const [viewerCard, setViewerCard] = useState<{
    title: string;
    asset: UserAssetItem;
  } | null>(null);
  const [expiredDialogOpen, setExpiredDialogOpen] = useState(false);

  useEffect(() => {
    let active = true;
    let requestNumber = 0;
    const sync = () => {
      const nextToken = getAuthToken();
      const currentRequest = ++requestNumber;
      setUser(getStoredUser());
      setToken(nextToken);
      setAssetsError(null);

      if (!nextToken) {
        setAssets([]);
        setAssetsLoading(false);
        return;
      }

      setAssetsLoading(true);
      Promise.all([
        fetchMyAssets(nextToken),
        fetchCurrentUser(nextToken).catch(() => null),
      ])
        .then(([response, meRes]) => {
          if (active && currentRequest === requestNumber) {
            setAssets(response.items);
            if (meRes?.user) {
              setUser(meRes.user);
              updateStoredUser(meRes.user);
            }
          }
        })
        .catch((err: unknown) => {
          if (active && currentRequest === requestNumber) {
            setAssetsError(
              err instanceof Error ? err.message : "Failed to load your images."
            );
          }
        })
        .finally(() => {
          if (active && currentRequest === requestNumber) {
            setAssetsLoading(false);
          }
        });
    };

    sync();
    window.addEventListener(AUTH_CHANGE_EVENT, sync);
    return () => {
      active = false;
      window.removeEventListener(AUTH_CHANGE_EVENT, sync);
    };
  }, []);

  const profilePhoto = assets.find((asset) => asset.kind === "profile-photo");
  const idCard = assets.find((asset) => asset.kind === "id-card");
  const drivingLicense = assets.find((asset) => asset.kind === "driving-license");

  const hasResidentIdDoc = Boolean(
    idCard || user?.details?.idIssueDate?.trim() || user?.details?.idExpiry?.trim(),
  );
  const hasDrivingLicenseDoc = Boolean(
    drivingLicense ||
      user?.details?.licenseType?.trim() ||
      user?.details?.licenseIssueDate?.trim() ||
      user?.details?.licenseExpiry?.trim(),
  );

  const documentCards = [
    ...(hasResidentIdDoc
      ? [
          {
            kind: "id-card" as const,
            title: t.home.idCard,
            asset: idCard,
            expired: isDocumentExpired(user?.details?.idExpiry),
            placeholderClass: "from-slate-500 to-slate-700",
          },
        ]
      : []),
    ...(hasDrivingLicenseDoc
      ? [
          {
            kind: "driving-license" as const,
            title: t.home.drivingLicense,
            asset: drivingLicense,
            expired: isDocumentExpired(user?.details?.licenseExpiry),
            placeholderClass: "from-[#00A0B5] to-[#006B7D]",
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      <section className="relative -mx-4 -mt-5 px-4 pb-1 pt-1.5">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[56px] bg-[#00653B]" />
        <div className="relative z-10 mx-auto max-w-lg">
          <Link
            href="/profile"
            aria-label={t.profile.accountTitle}
            className="flex min-h-[86px] items-center gap-4 rounded-[16px] bg-white px-4 py-3.5 shadow-[0_4px_16px_rgba(0,0,0,0.2)] dark:bg-[#313235]"
          >
            {profilePhoto && token ? (
              <ProtectedAssetImage
                token={token}
                assetId={profilePhoto.id}
                revision={profilePhoto.updatedAt}
                alt={t.home.profilePhoto}
                unavailableText={t.home.profilePhotoUnavailable}
                className="h-[56px] w-[56px] shrink-0 rounded-[12px] object-cover"
              />
            ) : (
              <div className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-[12px] bg-[#EFF5F2] text-[#006B44] dark:bg-[#414344] dark:text-[#B6E8D9]">
                <UserRound className="h-8 w-8" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-[17.5px] font-extrabold uppercase tracking-wide text-slate-900 dark:text-white">
                {user?.fullName || t.home.digitalDocuments}
              </div>
              <div dir="ltr" className="font-ui-oblique mt-1 truncate text-[12.5px] font-medium text-slate-600 dark:text-slate-300">
                {t.home.idNoLabel}: {user?.userId || user?.passCode || ""}
              </div>
            </div>
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-lg space-y-4 pb-1">
        {/* Dismissible Important Updates banner matching 06_home_dashboard_top.png */}
        {showUpdateNotice && (
          <div className="rounded-2xl border border-slate-200/80 border-s-4 border-s-[#60A5FA] bg-white p-4 text-slate-900 shadow-sm dark:border-[#484C50] dark:border-s-[#60A5FA] dark:bg-[#313235] dark:text-white">
            <div className="flex items-start gap-3.5">
              <SolidInfoBadge className="h-9 w-9 shrink-0" />
              <div className="min-w-0 flex-1">
                <h2 className="font-ui-oblique text-[15px] font-bold">Get Important Updates</h2>
                <p className="font-ui-oblique mt-1 text-[13px] leading-relaxed text-slate-500 dark:text-slate-200">
                  Allow notifications to never miss crucial information.
                </p>
                <div className="mt-3 flex items-center justify-end gap-3">
                  <Link
                    href="/notifications"
                    className="font-ui-oblique text-[13px] font-semibold text-[#006B44] transition hover:underline dark:text-[#B3E2CA]"
                  >
                    Turn On Notifications
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowUpdateNotice(false)}
                    aria-label="Dismiss"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Take a Quick Survey banner matching home_video_28.png */}
        {!surveyDone ? (
          <div className="rounded-[16px] bg-[#D3EDE0] p-4 text-[#0B3B24] shadow-sm dark:bg-[#045735] dark:text-white">
            <div className="flex items-start gap-3.5">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#00653B]/12 text-[#00653B] dark:bg-[#B3E2CA] dark:text-[#045735]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="h-5 w-5"
                >
                  <path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-4 3v-3H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
                  <path d="M8 9h8" />
                  <path d="M8 12.5h5" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-ui-oblique text-[15.5px] font-bold leading-snug">
                  Take a Quick Survey
                </h2>
                <p className="font-ui-oblique mt-1.5 text-[13px] leading-[1.45] text-[#145334] dark:text-emerald-50/90">
                  Share your experience with {t.brandName} to help us improve.
                </p>
                <div className="mt-4 flex justify-end pr-0.5">
                  <button
                    type="button"
                    onClick={() => setSurveyOpen(true)}
                    className="font-ui-oblique text-[14px] font-semibold text-[#00653B] transition hover:underline dark:text-[#B3E2CA] dark:hover:text-white"
                  >
                    Start Survey
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-[16px] bg-[#045735] px-4 py-3 text-xs font-semibold text-[#B3E2CA] shadow-sm">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Thank you for submitting your experience survey!
            </span>
          </div>
        )}

        {assetsError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
          >
            {assetsError}
          </div>
        )}
        <div className="flex items-center justify-between gap-3 px-0.5 pt-1">
          <h1 className="whitespace-nowrap text-[18px] font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t.home.digitalDocuments}
          </h1>
          <Link
            href="/pass"
            className="font-ui-oblique shrink-0 text-[13.5px] font-semibold text-[#006B44] dark:text-[#B3E2CA]"
          >
            {t.dashboard.seeAll}
          </Link>
        </div>
        {assetsLoading ? (
          <div className="flex aspect-[1.586/1] w-full items-center justify-center rounded-[16px] bg-white shadow-sm dark:bg-[#313235]">
            <Loader2 className="h-6 w-6 animate-spin text-[#00653B] dark:text-[#B3E2CA]" />
          </div>
        ) : documentCards.length === 0 ? (
          <div className="rounded-[16px] bg-white px-4 py-5 text-center shadow-sm dark:bg-[#313235]">
            <p className="font-ui-oblique text-xs font-semibold text-slate-500 dark:text-slate-300">
              No Digital Documents
            </p>
          </div>
        ) : documentCards.length === 1 ? (
        <div className="space-y-3.5">
          {documentCards.map((card) => {
            const cardVisual =
              card.kind === "id-card" && !card.asset && user && token ? (
                <div className="relative overflow-hidden rounded-[16px] shadow-[0_4px_16px_rgba(0,0,0,0.22)]">
                  <ResidentIdCard
                    user={user}
                    token={token}
                    photoAsset={profilePhoto}
                    qrContent={
                      user.passCode ? `ABSHER:PASS:${user.passCode}` : `ABSHER:ID:${user.userId}`
                    }
                    className="rounded-none shadow-none"
                  />
                  {card.expired && (
                    <span className="font-ui-oblique absolute bottom-3 start-3 z-20 rounded-full bg-[#9F1D2B] px-3 py-0.5 text-[11px] font-semibold text-white shadow">
                      Expired
                    </span>
                  )}
                </div>
              ) : card.asset && token ? (
                <div className="relative aspect-[1.586/1] overflow-hidden rounded-[16px] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.22)] dark:bg-[#313235]">
                  <ProtectedAssetImage
                    token={token}
                    assetId={card.asset.id}
                    revision={card.asset.updatedAt}
                    alt={card.title}
                    unavailableText={t.profile.imageUnavailable}
                    className="h-full w-full object-cover"
                  />
                  {card.expired && (
                    <span className="font-ui-oblique absolute bottom-3 start-3 rounded-full bg-[#9F1D2B] px-3 py-0.5 text-[11px] font-semibold text-white shadow">
                      Expired
                    </span>
                  )}
                </div>
              ) : (
                <div className="relative aspect-[1.586/1] overflow-hidden rounded-[16px] bg-[#3B3E42] shadow-[0_4px_14px_rgba(0,0,0,0.22)]">
                  <div
                    className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br ${
                      card.kind === "id-card"
                        ? "from-[#8F9296] via-[#66696D] to-[#393C40]"
                        : "from-[#009DB2] via-[#007484] to-[#004A56]"
                    }`}
                  >
                    <BrandSealWatermark className="pointer-events-none absolute -bottom-7 -end-4 h-36 w-36 brightness-0 invert opacity-75" />
                  </div>
                  <span className="font-ui-oblique absolute inset-x-0 top-0 whitespace-nowrap px-4 pt-3.5 text-[15px] font-semibold text-white">
                    {card.title}
                  </span>
                  {card.expired && (
                    <span className="font-ui-oblique absolute bottom-3 start-3 rounded-full bg-[#9F1D2B] px-3 py-0.5 text-[11px] font-semibold text-white shadow">
                      Expired
                    </span>
                  )}
                </div>
              );

            return card.expired ? (
              <button
                key={card.kind}
                type="button"
                onClick={() => setExpiredDialogOpen(true)}
                className="block w-full text-start transition hover:opacity-95"
              >
                {cardVisual}
              </button>
            ) : (
              <Link
                key={card.kind}
                href="/pass"
                className="block w-full transition hover:opacity-95"
              >
                {cardVisual}
              </Link>
            );
          })}
        </div>
        ) : (
        <div className="grid grid-cols-2 gap-3.5">
          {documentCards.map((card) => {
            const tileFace = (
              <>
                <div
                  className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br ${
                    card.kind === "id-card"
                      ? "from-[#8F9296] via-[#66696D] to-[#393C40]"
                      : "from-[#009DB2] via-[#007484] to-[#004A56]"
                  }`}
                >
                  <BrandSealWatermark className="pointer-events-none absolute -bottom-7 -end-4 h-28 w-28 brightness-0 invert opacity-75" />
                </div>
                <span className="font-ui-oblique absolute inset-x-0 top-0 whitespace-nowrap px-3.5 pt-3 text-[13px] font-semibold text-white">
                  {card.title}
                </span>
                {card.expired && (
                  <span className="font-ui-oblique absolute bottom-3 start-3 rounded-full bg-[#9F1D2B] px-3 py-0.5 text-[11px] font-semibold text-white shadow">
                    Expired
                  </span>
                )}
              </>
            );

            return card.expired ? (
              <button
                key={card.kind}
                type="button"
                onClick={() => setExpiredDialogOpen(true)}
                className="relative aspect-[1.45/1] overflow-hidden rounded-[16px] bg-[#3B3E42] text-start shadow-[0_4px_14px_rgba(0,0,0,0.22)] transition hover:ring-2 hover:ring-[#B3E2CA]/40"
              >
                {tileFace}
              </button>
            ) : (
              <Link
                key={card.kind}
                href={`/pass?doc=${card.kind}`}
                className="relative aspect-[1.45/1] overflow-hidden rounded-[16px] bg-[#3B3E42] shadow-[0_4px_14px_rgba(0,0,0,0.22)] transition hover:ring-2 hover:ring-[#B3E2CA]/40"
              >
                {tileFace}
              </Link>
            );
          })}
        </div>
        )}
      </section>

      <section className="relative -mx-4 -mb-24 mt-5 overflow-hidden bg-[#00653B] px-4 pb-28 pt-5 text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/absher/images/header_pattern.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 h-52 w-56 select-none object-cover object-left-top opacity-[0.12] brightness-0 invert"
        />
        <div className="relative z-10 mx-auto max-w-lg space-y-3.5">
        <h2 className="text-[19px] font-extrabold text-white">
          {t.home.quickServices}
        </h2>

        {/* 1. Full-width top card */}
        <Link
          href="/dashboard"
          className="flex items-center gap-4 rounded-[16px] bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.12)] transition hover:ring-2 hover:ring-white/30 dark:bg-[#313235]"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center text-[#00653B] dark:text-[#B3E2CA]">
            <ApkAssetIcon name="qa_car.svg" size={44} className="h-11 w-11" />
          </div>
          <div>
            <h3 className="font-ui-oblique text-[15px] font-bold text-slate-900 dark:text-white">
              {t.home.qaFleetTitle}
            </h3>
            <p className="font-ui-oblique mt-1 text-[12.5px] leading-snug text-slate-500 dark:text-slate-200">
              {t.home.qaFleetDesc}
            </p>
          </div>
        </Link>

        {/* 2. Middle 2x2 icon cards */}
        <div className="grid grid-cols-2 gap-3.5">
          <Link
            href="/enable-biometrics"
            className="flex min-h-[120px] flex-col justify-between rounded-[16px] bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.12)] transition hover:ring-2 hover:ring-white/30 dark:bg-[#313235]"
          >
            <div className="text-[#00653B] dark:text-[#B3E2CA]">
              <ApkAssetIcon name="fingerprint.svg" size={40} className="h-10 w-10" />
            </div>
            <div className="font-ui-oblique text-[13.5px] font-semibold text-slate-900 dark:text-white">
              {t.home.qaAuthTitle}
            </div>
          </Link>

          <Link
            href="/locations"
            className="flex min-h-[120px] flex-col justify-between rounded-[16px] bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.12)] transition hover:ring-2 hover:ring-white/30 dark:bg-[#313235]"
          >
            <div className="text-[#00653B] dark:text-[#B3E2CA]">
              <ApkAssetIcon name="travel.svg" size={40} className="h-10 w-10" />
            </div>
            <div className="font-ui-oblique text-[13.5px] font-semibold text-slate-900 dark:text-white">
              {t.home.qaTravelTitle}
            </div>
          </Link>

          <Link
            href="/dashboard"
            className="flex min-h-[120px] flex-col justify-between rounded-[16px] bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.12)] transition hover:ring-2 hover:ring-white/30 dark:bg-[#313235]"
          >
            <div className="text-[#00653B] dark:text-[#B3E2CA]">
              <ApkAssetIcon name="qa_accident.svg" size={40} className="h-10 w-10" />
            </div>
            <div className="font-ui-oblique text-[13.5px] font-semibold text-slate-900 dark:text-white">
              {t.home.qaReportTitle}
            </div>
          </Link>

          <Link
            href="/profile"
            className="flex min-h-[120px] flex-col justify-between rounded-[16px] bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.12)] transition hover:ring-2 hover:ring-white/30 dark:bg-[#313235]"
          >
            <div className="text-[#00653B] dark:text-[#B3E2CA]">
              <ApkAssetIcon name="qa_photo.svg" size={40} className="h-10 w-10" />
            </div>
            <div className="font-ui-oblique text-[13.5px] font-semibold text-slate-900 dark:text-white">
              {t.home.qaUpdatePhotoTitle}
            </div>
          </Link>
        </div>

        {/* 3. Full-width bottom card + overlapping circular mint Chat FAB */}
        <div className="relative">
          <Link
            href="/dashboard"
            className="flex items-center gap-4 rounded-[16px] bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.12)] transition hover:ring-2 hover:ring-white/30 dark:bg-[#313235]"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center text-[#00653B] dark:text-[#B3E2CA]">
              <ApkAssetIcon name="qa_weapon.svg" size={44} className="h-11 w-11" />
            </div>
            <div>
              <h3 className="font-ui-oblique text-[15px] font-bold text-slate-900 dark:text-white">
                {t.home.qaWeaponsTitle}
              </h3>
              <p className="font-ui-oblique mt-1 text-[12.5px] leading-snug text-slate-500 dark:text-slate-200">
                {t.home.qaWeaponsDesc}
              </p>
            </div>
          </Link>
        </div>

        {user?.role === "admin" && (
          <Link
            href="/admin"
            className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-[#006B44]/25 bg-white p-4 shadow-sm transition hover:border-[#006B44] dark:border-[#7DD3AC]/30 dark:bg-[#323334]"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#006B44]/10 text-[#006B44] dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold">{t.home.adminCardTitle}</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.home.adminCardDesc}
                </p>
              </div>
            </div>
            <span className="rounded-xl bg-[#006B44] px-3 py-1.5 text-xs font-semibold text-white">
              {t.nav.admin}
            </span>
          </Link>
        )}
        {surveyOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSurveyDone(true);
                setSurveyOpen(false);
              }}
              className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-5 shadow-2xl dark:border dark:border-[#484C50] dark:bg-[#313235]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Take a Quick Survey
                </h3>
                <button
                  type="button"
                  onClick={() => setSurveyOpen(false)}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-300">
                How would you rate your experience using {t.brandName} services?
              </p>
              <div className="flex justify-center gap-2 py-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSurveyRating(n)}
                    className={`rounded-xl p-2 transition ${
                      n <= surveyRating
                        ? "text-amber-400"
                        : "text-slate-300 dark:text-slate-600"
                    }`}
                  >
                    <Star className="h-7 w-7 fill-current" />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={surveyNotes}
                onChange={(e) => setSurveyNotes(e.target.value)}
                placeholder="Any comments or suggestions (optional)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:border-[#00653B] dark:border-[#484C50] dark:bg-[#191919] dark:text-white"
              />
              <button
                type="submit"
                className="w-full rounded-2xl bg-[#00653B] py-2.5 text-sm font-semibold text-white hover:bg-[#005230] dark:bg-[#B3E2CA] dark:text-[#003820]"
              >
                Submit Survey
              </button>
            </form>
          </div>
        )}
        {viewerCard && token && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#191919]/98 p-5 text-white backdrop-blur-sm"
          >
            <div className="flex items-center justify-between">
              <span className="font-ui-oblique text-sm font-bold text-slate-200">
                {viewerCard.title}
              </span>
              <button
                type="button"
                onClick={() => setViewerCard(null)}
                aria-label="Close document"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mx-auto w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-[#313235] shadow-2xl">
              <ProtectedAssetImage
                token={token}
                assetId={viewerCard.asset.id}
                revision={viewerCard.asset.updatedAt}
                alt={viewerCard.title}
                unavailableText={t.profile.imageUnavailable}
                className="max-h-[70vh] w-full object-contain"
              />
            </div>
            <div className="mx-auto flex w-full max-w-md justify-center">
              <button
                type="button"
                onClick={() => setViewerCard(null)}
                className="font-ui-oblique rounded-full bg-[#B3E2CA] px-6 py-2.5 text-xs font-bold text-[#003820]"
              >
                Close
              </button>
            </div>
          </div>
        )}
        {expiredDialogOpen && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-5 backdrop-blur-[1px]"
          >
            <div className="w-full max-w-sm rounded-[24px] bg-white p-6 text-slate-900 shadow-2xl dark:bg-[#313235] dark:text-white">
              <h3 className="font-ui-oblique text-[19px] font-extrabold">
                Digital Document Expired
              </h3>
              <p className="font-ui-oblique mt-2.5 text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-200">
                The Digital Document has expired. Please pull to update your Digital Documents.
              </p>
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setExpiredDialogOpen(false)}
                  className="font-ui-oblique rounded-xl px-4 py-2 text-sm font-bold text-[#00653B] transition hover:bg-emerald-50 dark:text-[#B3E2CA] dark:hover:bg-white/10"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      </section>
    </div>
  );
}
