"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  CreditCard,
  Download,
  FileText,
  Loader2,
  Moon,
  Save,
  User,
  UserRound,
  Users,
} from "lucide-react";
import { ProtectedAssetImage } from "@/components/ProtectedAssetImage";
import { BrandLoader } from "@/components/BrandLoader";
import { ApkAssetIcon } from "@/components/ApkAssetIcon";
import { useLang } from "@/components/LanguageContext";
import {
  downloadProtectedAsset,
  fetchCurrentUser,
  fetchMyAssets,
  updateOwnProfile,
  type AeroUser,
  type UserAssetItem,
  type UserAssetKind,
} from "@/lib/api";
import { getAuthToken, updateStoredUser } from "@/lib/storage";

type ProfileSubView =
  | "main"
  | "details"
  | "passport"
  | "resident-id"
  | "visa"
  | "driving-license";

function VisaDocumentIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
      <path d="M14 3v5h5" />
      <circle cx="9.8" cy="8.5" r="1.4" />
      <path d="M9 13h6" />
      <path d="M9 16h6" />
      <path d="M9 19h4" />
    </svg>
  );
}

function MotorcycleCardIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="2" y="3.5" width="24" height="17" rx="2.5" />
      <circle cx="9" cy="14.5" r="2.3" />
      <circle cx="19" cy="14.5" r="2.3" />
      <path d="M9 14.5h4.5l2.8-4.5h2.2" />
      <path d="M14 10h2.5" />
    </svg>
  );
}

export default function ProfilePage() {
  const { t, isRtl } = useLang();
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<AeroUser | null>(null);
  const [assets, setAssets] = useState<UserAssetItem[]>([]);
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(true);
  const [subView, setSubView] = useState<ProfileSubView>("main");
  const [subLoading, setSubLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [openAccordion, setOpenAccordion] = useState<
    "personal" | "sponsor" | "health" | "hajj" | null
  >("personal");
  const [passportExpanded, setPassportExpanded] = useState(true);
  const [licenseExpanded, setLicenseExpanded] = useState(true);

  const profilePhoto = assets.find((item) => item.kind === "profile-photo");
  const passportAsset = assets.find((item) => item.kind === "passport");
  const idCardAsset = assets.find((item) => item.kind === "id-card");
  const visaAsset = assets.find((item) => item.kind === "visa");
  const licenseAsset = assets.find((item) => item.kind === "driving-license");

  const handleCopy = async (key: string, value: string) => {
    if (!value) return;
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const openSubView = (next: ProfileSubView) => {
    setError(null);
    setNotice(null);
    if (next === "main" || next === "details") {
      setSubView(next);
      return;
    }
    setSubLoading(true);
    setSubView(next);
    setTimeout(() => setSubLoading(false), 240);
  };

  useEffect(() => {
    const authToken = getAuthToken();
    setToken(authToken);
    if (!authToken) {
      setLoading(false);
      setError(t.profile.signInRequired);
      return;
    }

    Promise.all([fetchCurrentUser(authToken), fetchMyAssets(authToken)])
      .then(([profileResponse, assetsResponse]) => {
        setProfile(profileResponse.user);
        setFullName(profileResponse.user.fullName);
        setAssets(assetsResponse.items);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : t.profile.loadFailed);
      })
      .finally(() => setLoading(false));
  }, [t.profile.loadFailed, t.profile.signInRequired]);

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    setBusy("profile");
    setError(null);
    setNotice(null);
    try {
      const response = await updateOwnProfile(token, fullName);
      setProfile(response.user);
      updateStoredUser(response.user);
      setNotice(t.profile.profileSaved);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.profile.saveFailed);
    } finally {
      setBusy(null);
    }
  };

  const handleDownload = async (asset: UserAssetItem) => {
    if (!token) return;
    setBusy(`download-${asset.id}`);
    setError(null);
    try {
      await downloadProtectedAsset(token, asset.id, asset.originalName);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.profile.downloadFailed);
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return <BrandLoader label={t.login.loadingInfo} />;
  }

  if (!profile || !token) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-white/10 dark:bg-[#242827]">
        <h1 className="text-lg font-semibold">{t.profile.title}</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {error || t.profile.signInRequired}
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex rounded-xl bg-[#00653B] px-5 py-2.5 text-sm font-semibold text-white"
        >
          {t.nav.signIn}
        </Link>
      </div>
    );
  }

  const subViewTitles: Record<ProfileSubView, string> = {
    main: "My Profile",
    details: "My Personal Details",
    passport: "My Passport",
    "resident-id": "",
    visa: "",
    "driving-license": t.home.drivingLicense,
  };

  const cards: { kind: UserAssetKind; title: string; description: string }[] = [
    { kind: "profile-photo", title: t.profile.photoTitle, description: t.profile.photoDescription },
    { kind: "id-card", title: t.profile.idTitle, description: t.profile.idDescription },
    {
      kind: "driving-license",
      title: t.profile.drivingLicenseTitle,
      description: t.profile.drivingLicenseDescription,
    },
    { kind: "passport", title: t.profile.passportTitle, description: t.profile.passportDescription },
    { kind: "visa", title: t.profile.visaTitle, description: t.profile.visaDescription },
  ];

  const renderAssetBox = (kind: UserAssetKind, title: string, asset?: UserAssetItem) => (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-[#484C50] dark:bg-[#313235]">
      <div className={kind === "profile-photo" ? "aspect-square" : "aspect-[1.58/1]"}>
        {asset ? (
          <ProtectedAssetImage
            token={token}
            assetId={asset.id}
            revision={asset.updatedAt}
            alt={title}
            unavailableText={t.profile.imageUnavailable}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 bg-slate-50 px-4 text-center text-slate-400 dark:bg-[#232426]">
            {kind === "profile-photo" ? (
              <UserRound className="h-8 w-8" />
            ) : (
              <FileText className="h-8 w-8" />
            )}
            <span className="text-xs">{t.profile.notUploadedYet}</span>
          </div>
        )}
      </div>
      {asset && (
        <div className="flex items-center gap-2 p-4">
          <button
            type="button"
            onClick={() => void handleDownload(asset)}
            disabled={busy === `download-${asset.id}`}
            className="font-ui-oblique inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-60 dark:bg-white/10 dark:text-slate-200"
          >
            {busy === `download-${asset.id}` ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {t.profile.download}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-2xl space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      {/* Dedicated Video Header: <- My Profile (green) or <- Sub-page (dark) */}
      <div
        className={`sticky top-0 z-20 -mx-4 -mt-5 flex items-center gap-3 px-4 py-3.5 ${
          subView === "main"
            ? "bg-[#00653B] text-white"
            : "bg-[#F4F6F8] text-slate-900 dark:bg-[#191919] dark:text-white"
        }`}
      >
        {subView === "main" ? (
          <Link
            href="/"
            aria-label={t.login.back}
            className="flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-white/15"
          >
            <ArrowLeft className={`h-5 w-5 ${isRtl ? "rotate-180" : ""}`} />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => openSubView("main")}
            aria-label={t.login.back}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#00653B] hover:bg-black/5 dark:text-[#B3E2CA] dark:hover:bg-white/10"
          >
            <ArrowLeft className={`h-5 w-5 ${isRtl ? "rotate-180" : ""}`} />
          </button>
        )}
        {subViewTitles[subView] && (
          <h1 className="font-ui-oblique text-[17px] font-bold">{subViewTitles[subView]}</h1>
        )}
      </div>

      {subLoading ? (
        <BrandLoader label={t.login.loadingInfo} />
      ) : subView === "main" ? (
        <>
          {/* Video 00:34–00:37 My Profile half-green backdrop + overlapping card */}
          <section className="relative -mx-4 -mt-5 px-4 pb-2 pt-5">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[128px] bg-[#00653B]" />
            <div className="relative z-10 mx-auto max-w-lg">
              <div className="relative mt-7 rounded-2xl bg-white px-5 pb-5 pt-14 text-center shadow-sm dark:bg-[#313235]">
                <div className="absolute -top-9 left-1/2 h-20 w-20 -translate-x-1/2 overflow-hidden rounded-2xl bg-[#DFF0E7] shadow-md dark:bg-[#191919]">
                  {profilePhoto ? (
                    <ProtectedAssetImage
                      token={token}
                      assetId={profilePhoto.id}
                      revision={profilePhoto.updatedAt}
                      alt={profile.fullName}
                      unavailableText={t.home.profilePhotoUnavailable}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#006B44] dark:text-[#7DD3AC]">
                      <UserRound className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <h2 className="text-[17px] font-extrabold uppercase tracking-wide text-slate-900 dark:text-white">
                  {profile.fullName}
                </h2>
                <div
                  dir="ltr"
                  className="font-ui-oblique mt-1 flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-300"
                >
                  <span>
                    {t.home.idNoLabel} {profile.userId || profile.passCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy("id", profile.userId || profile.passCode)}
                    aria-label="Copy ID"
                    className="rounded p-1 text-[#006B44] hover:bg-emerald-50 dark:text-[#B3E2CA] dark:hover:bg-white/10"
                  >
                    {copiedKey === "id" ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => openSubView("details")}
                    className="font-ui-oblique inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#006B44] hover:underline dark:text-[#B3E2CA]"
                  >
                    <span>My Personal Details</span>
                    <ChevronRight className={`h-4 w-4 ${isRtl ? "rotate-180" : ""}`} />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <div className="mx-auto max-w-lg space-y-3.5">
            <div className="grid grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => openSubView("passport")}
                className="flex min-h-[118px] flex-col justify-between rounded-2xl bg-white p-4 text-start shadow-sm transition hover:ring-2 hover:ring-[#00653B]/20 dark:bg-[#313235]"
              >
                <ApkAssetIcon name="passport.svg" size={30} className="h-7 w-7" />
                <span className="font-ui-oblique text-sm font-semibold text-slate-900 dark:text-white">
                  My Passport
                </span>
              </button>
              <button
                type="button"
                onClick={() => openSubView("resident-id")}
                className="flex min-h-[118px] flex-col justify-between rounded-2xl bg-white p-4 text-start shadow-sm transition hover:ring-2 hover:ring-[#00653B]/20 dark:bg-[#313235]"
              >
                <ApkAssetIcon name="card.svg" size={30} className="h-7 w-7" />
                <span className="font-ui-oblique text-sm font-semibold text-slate-900 dark:text-white">
                  {t.home.idCard}
                </span>
              </button>
            </div>

            <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm dark:divide-white/10 dark:bg-[#313235]">
              <button
                type="button"
                onClick={() => openSubView("visa")}
                className="flex w-full items-center px-4 py-4 text-start text-sm font-semibold text-slate-900 transition hover:bg-slate-50 dark:text-white dark:hover:bg-white/5"
              >
                <span className="font-ui-oblique flex items-center gap-3.5">
                  <VisaDocumentIcon className="h-6 w-6 text-[#00653B] dark:text-[#B3E2CA]" />
                  My Visa
                </span>
              </button>
              <button
                type="button"
                onClick={() => openSubView("driving-license")}
                className="flex w-full items-center px-4 py-4 text-start text-sm font-semibold text-slate-900 transition hover:bg-slate-50 dark:text-white dark:hover:bg-white/5"
              >
                <span className="font-ui-oblique flex items-center gap-3.5">
                  <ApkAssetIcon name="card.svg" size={24} className="h-6 w-6" />
                  {t.home.drivingLicense}
                </span>
              </button>
            </div>

            <Link
              href="/locations"
              className="relative block overflow-hidden rounded-2xl bg-[#10B981] bg-cover bg-center p-4 shadow-sm"
              style={{ backgroundImage: "url('/absher/images/card_bg.webp')" }}
            >
              <div className="flex items-center justify-end">
                <span className="font-ui-oblique rounded-full bg-[#2E3133]/85 px-3 py-1 text-[11px] font-semibold text-white">
                  {profile.details?.travelStatus || "Inside Kingdom"}
                </span>
              </div>
              <div className="mt-5">
                <div className="text-[17px] font-extrabold text-[#151817]">My Travel Records</div>
                <div className="font-ui-oblique text-xs font-medium text-[#151817]/80">
                  Find your last trips details
                </div>
              </div>
            </Link>

            <Link
              href="/workers"
              className="flex items-center gap-3.5 rounded-2xl bg-white px-4 py-4 text-sm font-semibold text-slate-900 shadow-sm dark:bg-[#313235] dark:text-white"
            >
              <ApkAssetIcon name="family.svg" size={26} className="h-6 w-6" />
              <span className="font-ui-oblique">Labor Importations</span>
            </Link>
          </div>
        </>
      ) : subView === "passport" ? (
        <div className="mx-auto max-w-lg space-y-3.5">
          <div className="rounded-2xl bg-white p-4 shadow-sm dark:bg-[#313235]">
            <div className="font-ui-oblique text-xs text-slate-500 dark:text-slate-300">
              Amount deposit
            </div>
            <div dir="ltr" className="font-ui-oblique mt-1 text-base font-bold text-slate-900 dark:text-white">
              SAR 0.00
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl bg-white shadow-sm dark:bg-[#313235]">
            <button
              type="button"
              onClick={() => setPassportExpanded((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3.5 text-start"
            >
              <span className="flex items-center gap-3 text-[16px] font-extrabold text-slate-900 dark:text-white">
                <ApkAssetIcon name="passport.svg" size={24} className="h-6 w-6 text-slate-700 dark:text-slate-200" />
                Normal Passport
              </span>
              <ChevronDown
                className={`h-4 w-4 text-slate-400 transition ${
                  passportExpanded ? "rotate-180" : ""
                }`}
              />
            </button>
            {passportExpanded && (
              <div className="space-y-4 border-t border-slate-100 px-4 py-4 text-xs dark:border-white/10">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-ui-oblique text-slate-500 dark:text-slate-400">
                      Passport Number
                    </div>
                    <div dir="ltr" className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.details?.passportNumber || "—"}
                    </div>
                  </div>
                  {profile.details?.passportNumber && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy("passport", profile.details?.passportNumber || "")
                      }
                      aria-label="Copy Passport Number"
                      className="rounded p-1 text-[#006B44] dark:text-[#B3E2CA]"
                    >
                      {copiedKey === "passport" ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  )}
                </div>
                <div>
                  <div className="font-ui-oblique text-slate-500 dark:text-slate-400">Type</div>
                  <div className="font-ui-oblique mt-0.5 text-sm font-semibold">Normal</div>
                </div>
                <div>
                  <div className="font-ui-oblique text-slate-500 dark:text-slate-400">
                    Issuing Date
                  </div>
                  <div dir="ltr" className="font-ui-oblique mt-0.5 text-sm font-semibold">
                    {profile.details?.passportIssueDate || "—"}
                  </div>
                </div>
                <div>
                  <div className="font-ui-oblique text-slate-500 dark:text-slate-400">
                    Expiry Date
                  </div>
                  <div dir="ltr" className="font-ui-oblique mt-0.5 text-sm font-semibold">
                    {profile.details?.passportExpiry || "—"}
                  </div>
                </div>
                <div>
                  <div className="font-ui-oblique text-slate-500 dark:text-slate-400">
                    Issuing City
                  </div>
                  <div className="font-ui-oblique mt-0.5 text-sm font-semibold uppercase">
                    {profile.details?.birthCountry || "—"}
                  </div>
                </div>
                <div>
                  <div className="font-ui-oblique text-slate-500 dark:text-slate-400">Status</div>
                  <div className="font-ui-oblique mt-0.5 text-sm font-semibold">
                    {profile.details?.passportStatus || "—"}
                  </div>
                </div>
              </div>
            )}
          </div>
          {passportAsset && renderAssetBox("passport", t.profile.passportTitle, passportAsset)}
        </div>
      ) : subView === "resident-id" ? (
        <div className="mx-auto max-w-lg space-y-3.5">
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm dark:bg-[#313235]">
            <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5 text-[16px] font-extrabold dark:border-white/10">
              <ApkAssetIcon name="card.svg" size={26} className="h-6 w-6 text-slate-700 dark:text-slate-200" />
              <span>{t.home.idCard}</span>
            </div>
            <div className="space-y-4 px-4 py-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-ui-oblique text-xs text-slate-500 dark:text-slate-400">
                    Resident ID Number
                  </div>
                  <div dir="ltr" className="font-ui-oblique mt-0.5 text-sm font-semibold">
                    {profile.userId || profile.passCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy("rid", profile.userId || profile.passCode)}
                  aria-label="Copy Resident ID"
                  className="rounded p-1 text-[#006B44] dark:text-[#B3E2CA]"
                >
                  {copiedKey === "rid" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              <div>
                <div className="font-ui-oblique text-xs text-slate-500 dark:text-slate-400">
                  ID Version
                </div>
                <div dir="ltr" className="font-ui-oblique mt-0.5 text-sm font-semibold">1</div>
              </div>
              <div>
                <div className="font-ui-oblique text-xs text-slate-500 dark:text-slate-400">
                  Issuing Date
                </div>
                <div dir="ltr" className="font-ui-oblique mt-0.5 text-sm font-semibold">
                  {profile.details?.idIssueDate || "—"}
                </div>
              </div>
              <div>
                <div className="font-ui-oblique text-xs text-slate-500 dark:text-slate-400">
                  Expiry Date
                </div>
                <div dir="ltr" className="font-ui-oblique mt-0.5 text-sm font-semibold">
                  {profile.details?.idExpiry || "—"}
                </div>
              </div>
            </div>
          </div>
          {idCardAsset && renderAssetBox("id-card", t.profile.idTitle, idCardAsset)}
        </div>
      ) : subView === "visa" ? (
        <div className="mx-auto max-w-lg space-y-4">
          {!visaAsset ? (
            <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
              <VisaDocumentIcon className="h-14 w-14 text-slate-400 dark:text-slate-200" />
              <h2 className="mt-4 text-base font-extrabold text-slate-900 dark:text-white">
                No Visa
              </h2>
              <p className="font-ui-oblique mt-1.5 max-w-xs text-xs text-slate-500 dark:text-slate-300">
                Once you have a Visa, the details will display here.
              </p>
            </div>
          ) : (
            renderAssetBox("visa", t.profile.visaTitle, visaAsset)
          )}
        </div>
      ) : subView === "driving-license" ? (
        <div className="mx-auto max-w-lg space-y-3.5">
          <div className="rounded-2xl bg-white p-4 shadow-sm dark:bg-[#313235]">
            <div className="font-ui-oblique text-xs text-slate-500 dark:text-slate-300">
              Amount deposit
            </div>
            <div dir="ltr" className="font-ui-oblique mt-1 text-base font-bold text-slate-900 dark:text-white">
              SAR 0.00
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm dark:bg-[#313235]">
            <button
              type="button"
              onClick={() => setLicenseExpanded((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3.5 text-start"
            >
              <span className="flex items-center gap-3 text-[16px] font-extrabold text-slate-900 dark:text-white">
                <MotorcycleCardIcon className="h-6 w-7 text-slate-700 dark:text-slate-200" />
                {profile.details?.licenseType || "Motorcycle"}
              </span>
              <ChevronDown
                className={`h-4 w-4 text-slate-400 transition ${
                  licenseExpanded ? "rotate-180" : ""
                }`}
              />
            </button>
            {licenseExpanded && (
              <div className="space-y-4 border-t border-slate-100 px-4 py-4 text-xs dark:border-white/10">
                <div>
                  <div className="font-ui-oblique text-slate-500 dark:text-slate-400">Type</div>
                  <div className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {profile.details?.licenseType || "Motorcycle"}
                  </div>
                </div>
                <div>
                  <div className="font-ui-oblique text-slate-500 dark:text-slate-400">
                    Issuing Date
                  </div>
                  <div dir="ltr" className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {profile.details?.licenseIssueDate || "—"}
                  </div>
                </div>
                <div>
                  <div className="font-ui-oblique text-slate-500 dark:text-slate-400">
                    Expiry Date
                  </div>
                  <div dir="ltr" className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {profile.details?.licenseExpiry || "—"}
                  </div>
                </div>
                <div>
                  <div className="font-ui-oblique text-slate-500 dark:text-slate-400">Status</div>
                  <div className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {licenseAsset ? "Valid" : "—"}
                  </div>
                </div>
              </div>
            )}
          </div>
          {licenseAsset && renderAssetBox("driving-license", t.profile.drivingLicenseTitle, licenseAsset)}
        </div>
      ) : (
        <>
          <section className="space-y-3">
            <div className="overflow-hidden rounded-2xl bg-white shadow-sm dark:bg-[#313235]">
              <button
                type="button"
                onClick={() =>
                  setOpenAccordion((prev) => (prev === "personal" ? null : "personal"))
                }
                className="flex w-full items-center justify-between px-4 py-3.5 text-start"
              >
                <span className="font-ui-oblique flex items-center gap-3 text-[15px] font-bold text-slate-900 dark:text-white">
                  {profilePhoto ? (
                    <ProtectedAssetImage
                      token={token}
                      assetId={profilePhoto.id}
                      revision={profilePhoto.updatedAt}
                      alt={profile.fullName}
                      unavailableText={t.home.profilePhotoUnavailable}
                      className="h-9 w-9 rounded-lg object-cover"
                    />
                  ) : (
                    <UserRound className="h-5 w-5 text-[#00653B] dark:text-[#B3E2CA]" />
                  )}
                  Personal Details
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition ${
                    openAccordion === "personal" ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openAccordion === "personal" && (
                <div className="space-y-3.5 border-t border-slate-100 px-4 py-4 text-xs dark:border-white/10">
                  <div>
                    <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">Name</div>
                    <div className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.fullName}
                    </div>
                  </div>
                  <div>
                    <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">
                      Birth City
                    </div>
                    <div className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.details?.birthCity || "-"}
                    </div>
                  </div>
                  <div>
                    <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">
                      Birth Country/Region
                    </div>
                    <div className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.details?.birthCountry || "-"}
                    </div>
                  </div>
                  <div>
                    <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">
                      Date of Birth
                    </div>
                    <div dir="ltr" className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.details?.dateOfBirth || "-"}
                    </div>
                  </div>
                  <div>
                    <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">
                      Marital Status
                    </div>
                    <div className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.details?.maritalStatus || "-"}
                    </div>
                  </div>
                  <div>
                    <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">
                      No. of sponsorship transfers
                    </div>
                    <div dir="ltr" className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.details?.sponsorshipTransfers ?? "0"}
                    </div>
                  </div>
                  <div>
                    <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">
                      Religion
                    </div>
                    <div className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.details?.religion || "-"}
                    </div>
                  </div>
                  <div>
                    <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">
                      Work Permit
                    </div>
                    <div className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.details?.workPermit || "-"}
                    </div>
                  </div>
                  <div>
                    <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">
                      Biometrics Collected
                    </div>
                    <div className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.biometricEnabled ? "Yes" : "No"}
                    </div>
                  </div>
                  <div>
                    <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">
                      Travel Status
                    </div>
                    <div className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.details?.travelStatus || "Inside"}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-2xl bg-white shadow-sm dark:bg-[#313235]">
              <button
                type="button"
                onClick={() =>
                  setOpenAccordion((prev) => (prev === "sponsor" ? null : "sponsor"))
                }
                className="flex w-full items-center justify-between px-4 py-3.5 text-start"
              >
                <span className="flex items-center gap-3 text-[16px] font-extrabold text-slate-900 dark:text-white">
                  <User className="h-7 w-7 stroke-[1.5] text-slate-600 dark:text-slate-200" />
                  Sponsor Details
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition ${
                    openAccordion === "sponsor" ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openAccordion === "sponsor" && (
                <div className="space-y-4 border-t border-slate-100 px-4 py-4 text-xs dark:border-white/10">
                  <div>
                    <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">
                      Sponsor Name
                    </div>
                    <div className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.details?.sponsorName || "-"}
                    </div>
                  </div>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">
                        Sponsor ID Number
                      </div>
                      <div dir="ltr" className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                        {profile.details?.sponsorId || "-"}
                      </div>
                    </div>
                    {profile.details?.sponsorId && (
                      <button
                        type="button"
                        onClick={() => void handleCopy("sponsor", profile.details?.sponsorId || "")}
                        aria-label="Copy Sponsor ID"
                        className="rounded p-1 text-[#00653B] dark:text-[#B3E2CA]"
                      >
                        {copiedKey === "sponsor" ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-2xl bg-white shadow-sm dark:bg-[#313235]">
              <button
                type="button"
                onClick={() =>
                  setOpenAccordion((prev) => (prev === "health" ? null : "health"))
                }
                className="flex w-full items-center justify-between px-4 py-3.5 text-start"
              >
                <span className="flex items-center gap-3 text-[16px] font-extrabold text-slate-900 dark:text-white">
                  <Moon className="h-7 w-7 stroke-[1.5] text-slate-600 dark:text-slate-200" />
                  Health Insurance
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition ${
                    openAccordion === "health" ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openAccordion === "health" && (
                <div className="space-y-4 border-t border-slate-100 px-4 py-4 text-xs dark:border-white/10">
                  <div>
                    <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">
                      Issuing Date
                    </div>
                    <div dir="ltr" className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.details?.healthIssueDate || "-"}
                    </div>
                  </div>
                  <div>
                    <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">
                      Expiry Date
                    </div>
                    <div dir="ltr" className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.details?.healthExpiryDate || "-"}
                    </div>
                  </div>
                  <div>
                    <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">
                      Blood Type
                    </div>
                    <div dir="ltr" className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.details?.bloodType || "-"}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-2xl bg-white shadow-sm dark:bg-[#313235]">
              <button
                type="button"
                onClick={() =>
                  setOpenAccordion((prev) => (prev === "hajj" ? null : "hajj"))
                }
                className="flex w-full items-center justify-between px-4 py-3.5 text-start"
              >
                <span className="flex items-center gap-3 text-[16px] font-extrabold text-slate-900 dark:text-white">
                  <ApkAssetIcon name="kaaba.svg" size={28} className="h-7 w-7 text-slate-600 dark:text-slate-200" />
                  Hajj Details
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition ${
                    openAccordion === "hajj" ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openAccordion === "hajj" && (
                <div className="space-y-4 border-t border-slate-100 px-4 py-4 text-xs dark:border-white/10">
                  <div>
                    <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">
                      Hajj Status
                    </div>
                    <div className="mt-1.5">
                      <span className="font-ui-oblique inline-flex items-center gap-2 rounded-full bg-[#00653B] px-3 py-1 text-xs font-semibold text-white">
                        <span className="h-2 w-2 rounded-full bg-[#B3E2CA]" />
                        {profile.details?.hajjStatus || "Eligible for Hajj"}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-400">
                      Last Hajj Year
                    </div>
                    <div dir="ltr" className="font-ui-oblique mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.details?.lastHajjYear || "-"}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {notice && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
              {notice}
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSaveProfile}
            className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-[#484C50] dark:bg-[#313235]"
          >
            <h2 className="font-ui-oblique flex items-center gap-2 text-sm font-semibold">
              <UserRound className="h-4 w-4 text-[#00653B] dark:text-[#B3E2CA]" />
              {t.profile.accountTitle}
            </h2>
            <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>{t.profile.fullName}</span>
              <input
                type="text"
                minLength={2}
                maxLength={80}
                required
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#00653B] dark:border-white/10 dark:bg-[#191919] dark:text-white"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#191919]">
                <div className="text-[11px] text-slate-500">{t.profile.userId}</div>
                <div dir="ltr" className="mt-1 break-all text-sm font-semibold">
                  {profile.userId}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#191919]">
                <div className="text-[11px] text-slate-500">{t.profile.email}</div>
                <div dir="ltr" className="mt-1 break-all text-sm font-semibold">
                  {profile.email || "—"}
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.profile.adminControls}</p>
            <button
              type="submit"
              disabled={busy === "profile"}
              className="inline-flex items-center gap-2 rounded-xl bg-[#00653B] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy === "profile" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {busy === "profile" ? t.profile.saving : t.profile.saveProfile}
            </button>
          </form>

          <section id="documents-section" className="space-y-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t.profile.documentsTitle}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {t.profile.documentsSubtitle}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {cards.map((card) => {
                const asset = assets.find((item) => item.kind === card.kind);
                return (
                  <article key={card.kind} className="space-y-2">
                    <div className="px-1">
                      <div className="font-ui-oblique text-xs font-bold text-slate-700 dark:text-slate-200">
                        {card.title}
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {card.description}
                      </p>
                    </div>
                    {renderAssetBox(card.kind, card.title, asset)}
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
