"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  CreditCard,
  Download,
  FileText,
  HeartPulse,
  ImagePlus,
  Loader2,
  MapPin,
  Save,
  Trash2,
  UserRound,
} from "lucide-react";
import { ProtectedAssetImage } from "@/components/ProtectedAssetImage";
import { BrandLoader } from "@/components/BrandLoader";
import { useLang } from "@/components/LanguageContext";
import {
  deleteMyAsset,
  downloadProtectedAsset,
  fetchCurrentUser,
  fetchMyAssets,
  updateOwnProfile,
  uploadMyAsset,
  type AeroUser,
  type UserAssetItem,
  type UserAssetKind,
} from "@/lib/api";
import { getAuthToken, updateStoredUser } from "@/lib/storage";

export default function ProfilePage() {
  const { t, isRtl } = useLang();
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<AeroUser | null>(null);
  const [assets, setAssets] = useState<UserAssetItem[]>([]);
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<"personal" | "sponsor" | "health" | null>("personal");

  const profilePhoto = assets.find((item) => item.kind === "profile-photo");
  const handleCopyId = async () => {
    const idVal = profile?.userId || profile?.passCode || "";
    if (!idVal) return;
    await navigator.clipboard.writeText(idVal);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1600);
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

  const handleUpload = async (kind: UserAssetKind, file: File) => {
    if (!token) return;
    setBusy(kind);
    setError(null);
    setNotice(null);
    try {
      const response = await uploadMyAsset(token, kind, file);
      setAssets((current) => [
        ...current.filter((asset) => asset.kind !== kind),
        response.asset,
      ]);
      setNotice(t.profile.imageSaved);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.profile.uploadFailed);
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async (kind: UserAssetKind) => {
    if (!token || !window.confirm(t.profile.confirmDelete)) return;
    setBusy(kind);
    setError(null);
    setNotice(null);
    try {
      await deleteMyAsset(token, kind);
      setAssets((current) => current.filter((asset) => asset.kind !== kind));
      setNotice(t.profile.imageDeleted);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.profile.deleteFailed);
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
    return <BrandLoader />;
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
          className="mt-5 inline-flex rounded-xl bg-[#0B6E4F] px-5 py-2.5 text-sm font-semibold text-white"
        >
          {t.nav.signIn}
        </Link>
      </div>
    );
  }

  const cards: { kind: UserAssetKind; title: string; description: string }[] = [
    {
      kind: "profile-photo",
      title: t.profile.photoTitle,
      description: t.profile.photoDescription,
    },
    {
      kind: "id-card",
      title: t.profile.idTitle,
      description: t.profile.idDescription,
    },
    {
      kind: "driving-license",
      title: t.profile.drivingLicenseTitle,
      description: t.profile.drivingLicenseDescription,
    },
    {
      kind: "passport",
      title: t.profile.passportTitle,
      description: t.profile.passportDescription,
    },
    {
      kind: "visa",
      title: t.profile.visaTitle,
      description: t.profile.visaDescription,
    },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      {/* Video-style My Profile top banner & overlapping ID card */}
      <section className="-mx-4 -mt-5 bg-[#00653B] px-4 pb-6 pt-5">
        <div className="mx-auto max-w-lg">
          <div className="relative mt-6 rounded-2xl bg-white px-5 pb-4 pt-12 text-center shadow-sm dark:bg-[#313235]">
            <div className="absolute -top-9 left-1/2 h-18 w-18 -translate-x-1/2 overflow-hidden rounded-2xl border-4 border-white bg-[#DFF0E7] shadow-md dark:border-[#313235] dark:bg-[#191919]">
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
            <h1 className="text-[17px] font-bold uppercase tracking-wide text-slate-900 dark:text-white">
              {profile.fullName}
            </h1>
            <div dir="ltr" className="mt-1 flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-300">
              <span>
                {t.home.idNoLabel}: {profile.userId || profile.passCode}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyId()}
                aria-label="Copy ID"
                className="rounded p-1 text-[#006B44] hover:bg-emerald-50 dark:text-[#7DD3AC] dark:hover:bg-white/10"
              >
                {copiedId ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
            <a
              href="#personal-details"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#006B44] hover:underline dark:text-[#B8E0CB]"
            >
              <span>My Personal Details</span>
              <ChevronRight className={`h-3.5 w-3.5 ${isRtl ? "rotate-180" : ""}`} />
            </a>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <a
              href="#documents-section"
              className="flex min-h-[104px] flex-col justify-between rounded-2xl bg-white p-4 shadow-sm transition hover:ring-2 hover:ring-white/40 dark:bg-[#313235]"
            >
              <FileText className="h-6 w-6 text-[#00653B] dark:text-[#B3E2CA]" />
              <span className="text-sm font-semibold text-slate-900 dark:text-white">My Passport</span>
            </a>
            <a
              href="#documents-section"
              className="flex min-h-[104px] flex-col justify-between rounded-2xl bg-white p-4 shadow-sm transition hover:ring-2 hover:ring-white/40 dark:bg-[#313235]"
            >
              <CreditCard className="h-6 w-6 text-[#00653B] dark:text-[#B3E2CA]" />
              <span className="text-sm font-semibold text-slate-900 dark:text-white">{t.home.idCard}</span>
            </a>
          </div>

          <div className="mt-3 space-y-2.5">
            <Link
              href="/pass"
              className="flex items-center justify-between rounded-2xl bg-white px-4 py-3.5 text-sm font-semibold text-slate-900 shadow-sm dark:bg-[#313235] dark:text-white"
            >
              <span className="flex items-center gap-3">
                <CreditCard className="h-5 w-5 text-[#00653B] dark:text-[#B3E2CA]" />
                {t.home.drivingLicense} &amp; Digital Pass
              </span>
              <ChevronRight className={`h-4 w-4 text-slate-400 ${isRtl ? "rotate-180" : ""}`} />
            </Link>
            <Link
              href="/locations"
              className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-[#00653B] to-[#048554] px-4 py-4 text-white shadow-sm"
            >
              <div>
                <div className="text-sm font-bold">My Travel &amp; Service Desks</div>
                <div className="text-xs text-emerald-100">Find branch offices &amp; activation kiosks</div>
              </div>
              <MapPin className="h-5 w-5 text-[#B8E0CB]" />
            </Link>
          </div>
        </div>
      </section>

      <header id="personal-details" className="pt-1">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">My Personal Details</h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Verified member record managed by your administrator.
        </p>
      </header>

      {/* Collapsible Video-Style Accordions: Personal / Sponsor / Health & Travel */}
      <section className="space-y-2.5">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-[#484C50] dark:bg-[#313235]">
          <button
            type="button"
            onClick={() => setOpenAccordion((prev) => (prev === "personal" ? null : "personal"))}
            className="flex w-full items-center justify-between px-4 py-3.5 text-start"
          >
            <span className="flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-white">
              <UserRound className="h-4 w-4 text-[#00653B] dark:text-[#B3E2CA]" />
              Personal Details
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition ${
                openAccordion === "personal" ? "rotate-180" : ""
              }`}
            />
          </button>
          {openAccordion === "personal" && (
            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 px-4 py-3.5 text-xs dark:border-[#484C50]">
              <div>
                <div className="font-card-label text-[11px] text-slate-500 dark:text-slate-400">Name</div>
                <div className="font-card-value mt-0.5 font-semibold text-slate-900 dark:text-white">
                  {profile.fullName}
                </div>
              </div>
              <div>
                <div className="font-card-label text-[11px] text-slate-500 dark:text-slate-400">Birth Country/Region</div>
                <div className="font-card-value mt-0.5 font-semibold text-slate-900 dark:text-white">
                  {profile.details?.birthCountry || "—"}
                </div>
              </div>
              <div>
                <div className="font-card-label text-[11px] text-slate-500 dark:text-slate-400">Birth City</div>
                <div className="font-card-value mt-0.5 font-semibold text-slate-900 dark:text-white">
                  {profile.details?.birthCity || "—"}
                </div>
              </div>
              <div>
                <div className="font-card-label text-[11px] text-slate-500 dark:text-slate-400">Date of Birth</div>
                <div dir="ltr" className="font-card-value mt-0.5 font-semibold text-slate-900 dark:text-white">
                  {profile.details?.dateOfBirth || "—"}
                </div>
              </div>
              <div>
                <div className="font-card-label text-[11px] text-slate-500 dark:text-slate-400">Marital Status</div>
                <div className="font-card-value mt-0.5 font-semibold text-slate-900 dark:text-white">
                  {profile.details?.maritalStatus || "—"}
                </div>
              </div>
              <div>
                <div className="font-card-label text-[11px] text-slate-500 dark:text-slate-400">Religion</div>
                <div className="font-card-value mt-0.5 font-semibold text-slate-900 dark:text-white">
                  {profile.details?.religion || "—"}
                </div>
              </div>
              <div>
                <div className="font-card-label text-[11px] text-slate-500 dark:text-slate-400">Biometrics Collected</div>
                <div className="font-card-value mt-0.5 font-semibold text-slate-900 dark:text-white">
                  {profile.biometricEnabled ? "Yes" : "No"}
                </div>
              </div>
              <div>
                <div className="font-card-label text-[11px] text-slate-500 dark:text-slate-400">Travel Status</div>
                <div className="font-card-value mt-0.5 font-semibold text-slate-900 dark:text-white">
                  {profile.details?.travelStatus || "Inside"}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-[#484C50] dark:bg-[#313235]">
          <button
            type="button"
            onClick={() => setOpenAccordion((prev) => (prev === "sponsor" ? null : "sponsor"))}
            className="flex w-full items-center justify-between px-4 py-3.5 text-start"
          >
            <span className="flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-white">
              <Building2 className="h-4 w-4 text-[#00653B] dark:text-[#B3E2CA]" />
              Sponsor Details
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition ${
                openAccordion === "sponsor" ? "rotate-180" : ""
              }`}
            />
          </button>
          {openAccordion === "sponsor" && (
            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 px-4 py-3.5 text-xs dark:border-[#484C50]">
              <div>
                <div className="font-card-label text-[11px] text-slate-500 dark:text-slate-400">Sponsor Name</div>
                <div className="font-card-value mt-0.5 font-semibold text-slate-900 dark:text-white">
                  {profile.details?.sponsorName || "—"}
                </div>
              </div>
              <div>
                <div className="font-card-label text-[11px] text-slate-500 dark:text-slate-400">Sponsor ID Number</div>
                <div dir="ltr" className="font-card-value mt-0.5 font-semibold text-slate-900 dark:text-white">
                  {profile.details?.sponsorId || "—"}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-[#484C50] dark:bg-[#313235]">
          <button
            type="button"
            onClick={() => setOpenAccordion((prev) => (prev === "health" ? null : "health"))}
            className="flex w-full items-center justify-between px-4 py-3.5 text-start"
          >
            <span className="flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-white">
              <HeartPulse className="h-4 w-4 text-[#00653B] dark:text-[#B3E2CA]" />
              Health &amp; Passport Info
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition ${
                openAccordion === "health" ? "rotate-180" : ""
              }`}
            />
          </button>
          {openAccordion === "health" && (
            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 px-4 py-3.5 text-xs dark:border-[#484C50]">
              <div>
                <div className="font-card-label text-[11px] text-slate-500 dark:text-slate-400">Blood Type</div>
                <div dir="ltr" className="font-card-value mt-0.5 font-semibold text-slate-900 dark:text-white">
                  {profile.details?.bloodType || "—"}
                </div>
              </div>
              <div>
                <div className="font-card-label text-[11px] text-slate-500 dark:text-slate-400">Border Number</div>
                <div dir="ltr" className="font-card-value mt-0.5 font-semibold text-slate-900 dark:text-white">
                  {profile.details?.borderNumber || "—"}
                </div>
              </div>
              <div>
                <div className="font-card-label text-[11px] text-slate-500 dark:text-slate-400">Passport Number</div>
                <div dir="ltr" className="font-card-value mt-0.5 font-semibold text-slate-900 dark:text-white">
                  {profile.details?.passportNumber || "—"}
                </div>
              </div>
              <div>
                <div className="font-card-label text-[11px] text-slate-500 dark:text-slate-400">Passport Expiry</div>
                <div dir="ltr" className="font-card-value mt-0.5 font-semibold text-slate-900 dark:text-white">
                  {profile.details?.passportExpiry || "—"}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <header className="pt-1">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.profile.title}</h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t.profile.subtitle}</p>
      </header>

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
        className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#242827]"
      >
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <UserRound className="h-4 w-4 text-[#0B6E4F] dark:text-[#7DD3AC]" />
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
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0B6E4F] dark:border-white/10 dark:bg-[#171A19] dark:text-white"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#171A19]">
            <div className="text-[11px] text-slate-500">{t.profile.userId}</div>
            <div dir="ltr" className="mt-1 break-all text-sm font-semibold">
              {profile.userId}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#171A19]">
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
          className="inline-flex items-center gap-2 rounded-xl bg-[#0B6E4F] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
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
            {t.profile.fileRules}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {cards.map((card) => {
            const asset = assets.find((item) => item.kind === card.kind);
            return (
              <article
                key={card.kind}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-white/10 dark:bg-[#242827]"
              >
                <div className={card.kind === "profile-photo" ? "aspect-square" : "aspect-[1.58/1]"}>
                  {asset ? (
                    <ProtectedAssetImage
                      token={token}
                      assetId={asset.id}
                      revision={asset.updatedAt}
                      alt={card.title}
                      unavailableText={t.profile.imageUnavailable}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-slate-50 text-slate-400 dark:bg-[#171A19]">
                      <ImagePlus className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <div className="space-y-3 p-4">
                  <div>
                    <h3 className="text-sm font-semibold">{card.title}</h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {card.description}
                    </p>
                  </div>
                  {asset && (
                    <p dir="ltr" className="truncate text-[11px] text-slate-500">
                      {asset.originalName}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-3 py-2 text-xs font-semibold text-white">
                      {busy === card.kind ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="h-3.5 w-3.5" />
                      )}
                      {asset ? t.profile.replace : t.profile.upload}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        disabled={busy === card.kind}
                        onChange={(event) => {
                          const file = event.currentTarget.files?.[0];
                          event.currentTarget.value = "";
                          if (file) void handleUpload(card.kind, file);
                        }}
                      />
                    </label>
                    {asset && (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleDownload(asset)}
                          disabled={busy === `download-${asset.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-60 dark:bg-white/10 dark:text-slate-200"
                        >
                          {busy === `download-${asset.id}` ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          {t.profile.download}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(card.kind)}
                          disabled={busy === card.kind}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-60 dark:bg-rose-950/50 dark:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {t.profile.delete}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
