"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  CreditCard,
  Info,
  MessageSquareText,
  Shield,
  Star,
  UserRound,
  X,
} from "lucide-react";
import { PalmMark } from "@/components/PalmMark";
import {
  fetchMyAssets,
  type AeroUser,
  type UserAssetItem,
} from "@/lib/api";
import {
  AUTH_CHANGE_EVENT,
  getAuthToken,
  getStoredUser,
} from "@/lib/storage";
import { useLang } from "@/components/LanguageContext";
import { ProtectedAssetImage } from "@/components/ProtectedAssetImage";
import {
  FleetCarIcon,
  ChatSparkleIcon,
  IncidentReportIcon,
  PermitsCarryIcon,
  TrafficNoticeIcon,
  TravelFoldMapIcon,
} from "@/components/PortalIcons";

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
      fetchMyAssets(nextToken)
        .then((response) => {
          if (active && currentRequest === requestNumber) {
            setAssets(response.items);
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
  const documentCards = [
    {
      kind: "id-card" as const,
      title: t.home.idCard,
      uploadText: t.home.uploadIdCard,
      asset: idCard,
      placeholderClass: "from-slate-500 to-slate-700",
    },
    {
      kind: "driving-license" as const,
      title: t.home.drivingLicense,
      uploadText: t.home.uploadDrivingLicense,
      asset: drivingLicense,
      placeholderClass: "from-[#00A0B5] to-[#006B7D]",
    },
  ];

  return (
    <div className="space-y-4">
      <section className="-mx-4 -mt-5 bg-[#00653B] px-4 pb-5 pt-4">
        <div className="mx-auto max-w-lg">
          <Link
            href="/profile"
            aria-label={t.profile.accountTitle}
            className="flex min-h-[92px] items-center gap-4 rounded-[18px] bg-white px-4 py-3 shadow-[0_4px_14px_rgba(0,0,0,0.12)] dark:bg-[#313235]"
          >
            {profilePhoto && token ? (
              <ProtectedAssetImage
                token={token}
                assetId={profilePhoto.id}
                revision={profilePhoto.updatedAt}
                alt={t.home.profilePhoto}
                unavailableText={t.home.profilePhotoUnavailable}
                className="h-14 w-14 shrink-0 rounded-xl border-2 border-white object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#EFF5F2] text-[#006B44] dark:bg-[#414344] dark:text-[#B6E8D9]">
                <UserRound className="h-8 w-8" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-[16px] font-bold uppercase tracking-wide text-slate-900 dark:text-white">
                {user?.fullName || t.home.digitalDocuments}
              </div>
              <div dir="ltr" className="mt-1 truncate text-[13px] font-medium text-slate-600 dark:text-slate-300">
                {t.home.idNoLabel}: {user?.userId || user?.passCode || ""}
              </div>
            </div>
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-lg space-y-4 pb-1">
        {/* Dismissible Important Updates banner matching video 02:28 */}
        {showUpdateNotice && (
          <div className="relative rounded-2xl border border-slate-200/80 bg-white p-4 text-slate-900 shadow-sm dark:border-[#484C50] dark:bg-[#313235] dark:text-white">
            <button
              type="button"
              onClick={() => setShowUpdateNotice(false)}
              aria-label="Dismiss"
              className="absolute end-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-start gap-3.5 pe-8">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-50 text-[#2581C4] dark:bg-sky-950/60 dark:text-sky-300">
                <Info className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[15px] font-bold">Get Important Updates</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-slate-500 dark:text-slate-300">
                  Allow notifications to never miss crucial information.
                </p>
                <div className="mt-2.5 flex justify-end">
                  <Link
                    href="/notifications"
                    className="text-[13px] font-semibold text-[#006B44] transition hover:underline dark:text-[#B8E0CB]"
                  >
                    Turn On Notifications
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Take a Quick Survey banner matching exact video color (#045735) */}
        {!surveyDone ? (
          <div className="rounded-2xl bg-[#045735] p-4 text-white shadow-sm">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B3E2CA] text-[#00653B]">
                <MessageSquareText className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[15px] font-bold text-white">
                  Take a Quick Survey
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-emerald-100/90">
                  Share your experience with Abdul to help us improve.
                </p>
                <div className="mt-2.5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSurveyOpen(true)}
                    className="text-[13px] font-semibold text-[#B3E2CA] transition hover:text-white"
                  >
                    Start Survey
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-2xl bg-[#045735] px-4 py-3 text-xs font-semibold text-[#B3E2CA] shadow-sm">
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
        <div className="flex items-center justify-between gap-3 px-1 pt-1">
          <h1 className="whitespace-nowrap text-[17px] font-bold tracking-tight text-slate-900 dark:text-white">
            {t.home.digitalDocuments}
          </h1>
          <Link
            href="/profile"
            className="shrink-0 text-[13px] font-semibold text-[#006B44] dark:text-[#AEE7D5]"
          >
            {t.dashboard.seeAll}
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {documentCards.map((card) => (
            <Link
              key={card.kind}
              href="/profile"
              className="relative aspect-[1.42/1] overflow-hidden rounded-[18px] bg-slate-500 shadow-[0_4px_14px_rgba(0,0,0,0.16)]"
            >
              {card.asset && token ? (
                <ProtectedAssetImage
                  token={token}
                  assetId={card.asset.id}
                  revision={card.asset.updatedAt}
                  alt={card.title}
                  unavailableText={t.profile.imageUnavailable}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br ${card.placeholderClass} px-2 pb-6 pt-6 text-white`}>
                  <CreditCard className="h-8 w-8 opacity-85" />
                  <PalmMark className="pointer-events-none absolute -bottom-5 -end-4 h-24 w-24 text-white/25" />
                </div>
              )}
              <span className="absolute inset-x-0 top-0 whitespace-nowrap bg-gradient-to-b from-black/55 to-transparent px-3 pb-5 pt-3 text-[13px] font-semibold text-white">
                {card.title}
              </span>
              {!card.asset && !assetsLoading && (
                <span className="absolute bottom-2 start-2 rounded-full bg-[#006B44] px-2.5 py-1 text-[10px] font-semibold text-white">
                  {card.uploadText}
                </span>
              )}
            </Link>
          ))}
        </div>
      </section>

      <section className="quick-access-arches relative -mx-4 mt-5 bg-[#00653B] px-4 py-4 text-white">
        <div className="mx-auto max-w-lg space-y-3.5">
        <h2 className="text-[17px] font-bold text-white">
          {t.home.quickServices}
        </h2>

        {/* 1. Full-width top card */}
        <Link
          href="/dashboard"
          className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-[0_1px_4px_rgba(0,0,0,0.04)] transition hover:ring-2 hover:ring-[#00653B]/20 dark:bg-[#313235]"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center text-[#00653B] dark:text-[#B3E2CA]">
            <FleetCarIcon className="h-12 w-12" />
          </div>
          <div>
            <h3 className="text-[15px] font-bold text-slate-900 dark:text-white">
              {t.home.qaFleetTitle}
            </h3>
            <p className="mt-0.5 text-xs leading-snug text-slate-500 dark:text-slate-300">
              {t.home.qaFleetDesc}
            </p>
          </div>
        </Link>

        {/* 2. Middle 2x2 icon cards */}
        <div className="grid grid-cols-2 gap-3.5">
          <Link
            href="/enable-biometrics"
            className="flex min-h-[122px] flex-col justify-between rounded-2xl bg-white p-4 shadow-[0_1px_4px_rgba(0,0,0,0.04)] transition hover:ring-2 hover:ring-[#00653B]/20 dark:bg-[#313235]"
          >
            <div className="text-[#00653B] dark:text-[#B3E2CA]">
              <Image
                src="/absher/icons/fingerprint.svg"
                alt=""
                width={40}
                height={40}
              />
            </div>
            <div className="text-[13.5px] font-semibold text-slate-900 dark:text-white">
              {t.home.qaAuthTitle}
            </div>
          </Link>

          <Link
            href="/locations"
            className="flex min-h-[122px] flex-col justify-between rounded-2xl bg-white p-4 shadow-[0_1px_4px_rgba(0,0,0,0.04)] transition hover:ring-2 hover:ring-[#00653B]/20 dark:bg-[#313235]"
          >
            <div className="text-[#00653B] dark:text-[#B3E2CA]">
              <TravelFoldMapIcon className="h-10 w-10" />
            </div>
            <div className="text-[13.5px] font-semibold text-slate-900 dark:text-white">
              {t.home.qaTravelTitle}
            </div>
          </Link>

          <Link
            href="/dashboard"
            className="flex min-h-[122px] flex-col justify-between rounded-2xl bg-white p-4 shadow-[0_1px_4px_rgba(0,0,0,0.04)] transition hover:ring-2 hover:ring-[#00653B]/20 dark:bg-[#313235]"
          >
            <div className="text-[#00653B] dark:text-[#B3E2CA]">
              <IncidentReportIcon className="h-10 w-10" />
            </div>
            <div className="text-[13.5px] font-semibold text-slate-900 dark:text-white">
              {t.home.qaReportTitle}
            </div>
          </Link>

          <Link
            href="/dashboard"
            className="flex min-h-[122px] flex-col justify-between rounded-2xl bg-white p-4 shadow-[0_1px_4px_rgba(0,0,0,0.04)] transition hover:ring-2 hover:ring-[#00653B]/20 dark:bg-[#313235]"
          >
            <div className="text-[#00653B] dark:text-[#B3E2CA]">
              <TrafficNoticeIcon className="h-10 w-10" />
            </div>
            <div className="text-[13.5px] font-semibold text-slate-900 dark:text-white">
              {t.home.qaTrafficTitle}
            </div>
          </Link>
        </div>

        {/* 3. Full-width bottom card + overlapping circular mint Chat FAB */}
        <div className="relative">
          <Link
            href="/dashboard"
            className="flex items-center gap-4 rounded-2xl bg-white p-4 pe-16 shadow-[0_1px_4px_rgba(0,0,0,0.04)] transition hover:ring-2 hover:ring-[#00653B]/20 dark:bg-[#313235]"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center text-[#00653B] dark:text-[#B3E2CA]">
              <PermitsCarryIcon className="h-12 w-12" />
            </div>
            <div>
              <h3 className="text-[15px] font-bold text-slate-900 dark:text-white">
                {t.home.qaWeaponsTitle}
              </h3>
              <p className="mt-0.5 text-xs leading-snug text-slate-500 dark:text-slate-300">
                {t.home.qaWeaponsDesc}
              </p>
            </div>
          </Link>

          <Link
            href="/dashboard"
            aria-label={t.home.qaReportTitle}
            className="absolute -bottom-3 end-2 flex h-13 w-13 items-center justify-center rounded-full bg-[#B3E2CA] text-[#00653B] shadow-lg transition hover:scale-105 hover:bg-[#9FD8BC]"
          >
            <ChatSparkleIcon className="h-7 w-7" />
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
                How would you rate your experience using Abdul services?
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
        </div>
      </section>
    </div>
  );
}
