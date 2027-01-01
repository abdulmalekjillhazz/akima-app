"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CreditCard,
  FileText,
  LogIn,
  QrCode,
  RefreshCw,
  WifiOff,
  X,
} from "lucide-react";
import {
  fetchCurrentUser,
  fetchMyAssets,
  fetchMyPass,
  type AeroUser,
  type PassSummary,
  type UserAssetItem,
} from "@/lib/api";
import { getAuthToken, getStoredUser, updateStoredUser } from "@/lib/storage";
import { loadEncryptedPassFromVault, saveEncryptedPassToVault } from "@/lib/secureCache";
import { isDocumentExpired } from "@/lib/dateUtils";
import { QrPreview } from "@/components/QrPreview";
import { ProtectedAssetImage } from "@/components/ProtectedAssetImage";
import { ResidentIdCard } from "@/components/ResidentIdCard";
import { BrandLoader } from "@/components/BrandLoader";
import { BrandMarkIcon, BrandSealWatermark } from "@/components/BrandMark";
import { useLang } from "@/components/LanguageContext";

type DocKind = "id-card" | "driving-license";

export default function PassPage() {
  const router = useRouter();
  const { t, isRtl } = useLang();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AeroUser | null>(null);
  const [pass, setPass] = useState<PassSummary | null>(null);
  const [assets, setAssets] = useState<UserAssetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fromOfflineVault, setFromOfflineVault] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [viewerDoc, setViewerDoc] = useState<{
    kind: DocKind;
    title: string;
    asset?: UserAssetItem;
  } | null>(null);
  const [viewerSlide, setViewerSlide] = useState<"card" | "qr">("card");
  const [autoOpenedFromNav, setAutoOpenedFromNav] = useState(false);
  const [expiredDialogOpen, setExpiredDialogOpen] = useState(false);
  const hasAutoOpenedRef = useRef(false);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const scrollToSlide = useCallback((slide: "card" | "qr") => {
    setViewerSlide(slide);
    const el = carouselRef.current;
    if (!el) return;
    const targetLeft = slide === "qr" ? el.clientWidth : 0;
    el.scrollTo({ left: targetLeft, behavior: "smooth" });
  }, []);

  const loadDocuments = useCallback(async (isRefresh = false) => {
    const authToken = getAuthToken();
    const storedUser = getStoredUser();
    setToken(authToken);
    setUser(storedUser);
    if (!authToken || !storedUser) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (isRefresh) {
      setRefreshing(true);
    }

    try {
      const [passRes, assetsRes, meRes] = await Promise.all([
        fetchMyPass(authToken),
        fetchMyAssets(authToken),
        fetchCurrentUser(authToken).catch(() => null),
      ]);
      setPass(passRes.pass);
      setAssets(assetsRes.items);
      if (meRes?.user) {
        setUser(meRes.user);
        updateStoredUser(meRes.user);
      }
      setFromOfflineVault(false);
      setLastUpdated(new Date());
      setError(null);
      await saveEncryptedPassToVault(meRes?.user ?? storedUser, passRes.pass);
    } catch (err) {
      const cached = await loadEncryptedPassFromVault(storedUser);
      if (cached) {
        setPass(cached.pass);
        setFromOfflineVault(true);
        setLastUpdated(new Date(cached.cachedAt));
      } else {
        setError(err instanceof Error ? err.message : "Failed to load digital documents.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDocuments(false);
  }, [loadDocuments]);

  useEffect(() => {
    if (loading || !pass || !token || !user || hasAutoOpenedRef.current) return;
    const idAsset = assets.find((a) => a.kind === "id-card");
    const licAsset = assets.find((a) => a.kind === "driving-license");
    const idExp = isDocumentExpired(user.details?.idExpiry);
    const licExp = isDocumentExpired(user.details?.licenseExpiry);
    const hasId = Boolean(
      idAsset || user.details?.idIssueDate?.trim() || user.details?.idExpiry?.trim(),
    );
    const hasLic = Boolean(
      licAsset ||
        user.details?.licenseType?.trim() ||
        user.details?.licenseIssueDate?.trim() ||
        user.details?.licenseExpiry?.trim(),
    );
    const validOptions: { kind: DocKind; title: string; asset?: UserAssetItem }[] = [
      ...(hasId && !idExp ? [{ kind: "id-card" as const, title: t.home.idCard, asset: idAsset }] : []),
      ...(hasLic && !licExp
        ? [{ kind: "driving-license" as const, title: t.home.drivingLicense, asset: licAsset }]
        : []),
    ];
    if (validOptions.length === 0) return;

    hasAutoOpenedRef.current = true;
    const requestedKind =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("doc")
        : null;
    const matched = validOptions.find((d) => d.kind === requestedKind) || validOptions[0];
    setViewerDoc(matched);
    setViewerSlide("card");
    setAutoOpenedFromNav(true);
  }, [assets, loading, pass, t.home.drivingLicense, t.home.idCard, token, user]);

  if (loading) {
    return <BrandLoader label={t.login.loadingInfo} />;
  }

  if (!pass || !token) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-white/10 dark:bg-[#313235]">
        <h1 className="text-lg font-semibold">{t.home.digitalDocuments}</h1>
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-300">
          {error || t.pass.authDesc}
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#00653B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#005230]"
        >
          <LogIn className="h-4 w-4" /> {t.nav.signIn}
        </Link>
      </div>
    );
  }

  const qrContent = pass.qrPayload || `ABSHER:PASS:${pass.passCode}`;
  const profilePhoto = assets.find((a) => a.kind === "profile-photo");
  const idCardAsset = assets.find((a) => a.kind === "id-card");
  const licenseAsset = assets.find((a) => a.kind === "driving-license");

  const idExpired = isDocumentExpired(user?.details?.idExpiry);
  const licenseExpired = isDocumentExpired(user?.details?.licenseExpiry);

  const hasIdCard = Boolean(
    idCardAsset || user?.details?.idIssueDate?.trim() || user?.details?.idExpiry?.trim(),
  );
  const hasLicense = Boolean(
    licenseAsset ||
      user?.details?.licenseType?.trim() ||
      user?.details?.licenseIssueDate?.trim() ||
      user?.details?.licenseExpiry?.trim(),
  );

  const formattedUpdated = lastUpdated
    ? lastUpdated.toLocaleString("en-US", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

  const openDocument = (kind: DocKind, title: string, expired: boolean, asset?: UserAssetItem) => {
    if (expired) {
      setExpiredDialogOpen(true);
      return;
    }
    setViewerDoc({ kind, title, asset });
    setViewerSlide("card");
  };

  const renderMetadataNoticeCard = (kind: DocKind) => {
    const isId = kind === "id-card";
    if (isId && user) {
      return (
        <ResidentIdCard
          user={user}
          token={token}
          photoAsset={profilePhoto}
          qrContent={qrContent}
          className="rounded-none shadow-none"
        />
      );
    }
    return (
      <div className="flex aspect-[1.58/1] flex-col items-center justify-center gap-2 bg-[#2B2D2F] p-5 text-center text-white">
        <FileText className="h-8 w-8 text-[#B3E2CA]" />
        <div className="font-ui-oblique text-sm font-bold">
          {t.home.drivingLicense}
        </div>
        <div className="font-ui-oblique text-xs text-slate-300">
          Type: {user?.details?.licenseType || "—"} • Expiry: {user?.details?.licenseExpiry || "—"}
        </div>
      </div>
    );
  };

  const docSections: {
    kind: DocKind;
    title: string;
    expired: boolean;
    asset?: UserAssetItem;
  }[] = [
    ...(hasIdCard
      ? [
          {
            kind: "id-card" as const,
            title: t.home.idCard,
            expired: idExpired,
            asset: idCardAsset,
          },
        ]
      : []),
    ...(hasLicense
      ? [
          {
            kind: "driving-license" as const,
            title: t.home.drivingLicense,
            expired: licenseExpired,
            asset: licenseAsset,
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto max-w-lg space-y-5 pb-6" dir={isRtl ? "rtl" : "ltr"}>
      {/* Header matching 17_digital_documents.png */}
      <div className="sticky top-0 z-20 -mx-4 -mt-5 flex items-center gap-3 bg-[#F4F6F8] px-4 py-3.5 dark:bg-[#191919]">
        <Link
          href="/"
          aria-label={t.login.back}
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#00653B] hover:bg-black/5 dark:text-[#B3E2CA] dark:hover:bg-white/10"
        >
          <ArrowLeft className={`h-5 w-5 ${isRtl ? "rotate-180" : ""}`} />
        </Link>
        <h1 className="font-ui-oblique text-[19px] font-extrabold text-slate-900 dark:text-white">
          Digital Documents
        </h1>
      </div>

      {/* Last updated + Pull/Tap to update matching 17_digital_documents.png */}
      <div className="text-center">
        <button
          type="button"
          onClick={() => void loadDocuments(true)}
          disabled={refreshing}
          className="font-ui-oblique inline-flex flex-col items-center gap-0.5 text-[11.5px] leading-snug text-slate-500 transition hover:text-[#00653B] dark:text-slate-300 dark:hover:text-[#B3E2CA]"
        >
          {formattedUpdated && <span>Last updated: {formattedUpdated}</span>}
          <span className="inline-flex items-center gap-1">
            {refreshing && <RefreshCw className="h-3 w-3 animate-spin" />}
            Pull to update.
          </span>
        </button>
      </div>

      {fromOfflineVault && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/50 dark:text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>{t.pass.offlineFallbackBanner}</span>
        </div>
      )}

      {docSections.length === 0 ? (
        <div className="flex min-h-[48vh] flex-col items-center justify-center text-center">
          <FileText className="h-14 w-14 text-slate-400 dark:text-slate-200" />
          <h2 className="mt-4 text-base font-extrabold text-slate-900 dark:text-white">
            No Digital Documents
          </h2>
          <p className="font-ui-oblique mt-1.5 max-w-xs text-xs text-slate-500 dark:text-slate-300">
            Once your administrator uploads your digital documents, they will display here.
          </p>
        </div>
      ) : (
      <div className="space-y-6">
        {docSections.map((doc) => (
          <section key={doc.kind} className="space-y-2.5">
            <h2 className="text-[18px] font-extrabold text-slate-900 dark:text-white">
              {doc.title}
            </h2>
            <button
              type="button"
              onClick={() => openDocument(doc.kind, doc.title, doc.expired, doc.asset)}
              className="block w-full overflow-hidden rounded-[18px] bg-white text-start shadow-[0_4px_16px_rgba(0,0,0,0.22)] transition hover:ring-2 hover:ring-[#B3E2CA]/50 dark:bg-[#313235]"
            >
              {doc.asset ? (
                <div className="relative aspect-[1.58/1] w-full overflow-hidden bg-slate-900">
                  <ProtectedAssetImage
                    token={token}
                    assetId={doc.asset.id}
                    revision={doc.asset.updatedAt}
                    alt={doc.title}
                    unavailableText={t.profile.imageUnavailable}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                renderMetadataNoticeCard(doc.kind)
              )}

              {doc.expired && (
                <div className="flex items-center gap-3.5 bg-[#2D2F31] px-4 py-3.5 text-white">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#9F1D2B] text-white">
                    <X className="h-4 w-4 stroke-[2.5]" />
                  </span>
                  <p className="font-ui-oblique text-[12.5px] leading-snug text-slate-200">
                    The document for this card is expired or invalid. Make sure you have a valid
                    document to use it.
                  </p>
                </div>
              )}
            </button>
          </section>
        ))}
      </div>
      )}

      {/* Fullscreen Horizontally Swipeable Card & QR Viewer */}
      {viewerDoc && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#252729] pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-[calc(env(safe-area-inset-top)+0.75rem)] text-white"
        >
          <div className="flex items-center justify-between gap-2 px-4">
            <span className="font-ui-oblique text-sm font-semibold text-slate-300">
              {viewerDoc.title}
            </span>
            <div className="flex items-center gap-2">
              {docSections.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setAutoOpenedFromNav(false);
                    setViewerDoc(null);
                  }}
                  className="font-ui-oblique rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/20"
                >
                  All Cards
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (autoOpenedFromNav) {
                    router.push("/");
                  } else {
                    setViewerDoc(null);
                  }
                }}
                aria-label="Close"
                className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
          </div>

          <div
            ref={carouselRef}
            dir="ltr"
            onScroll={(e) => {
              const el = e.currentTarget;
              if (el.clientWidth <= 0) return;
              const nextSlide = el.scrollLeft >= el.clientWidth * 0.5 ? "qr" : "card";
              if (nextSlide !== viewerSlide) setViewerSlide(nextSlide);
            }}
            className="flex flex-1 snap-x snap-mandatory overflow-x-auto scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {/* Slide 1: ID Card */}
            <div className="flex w-full shrink-0 snap-center items-center justify-center px-4">
              <div className="w-full max-w-[480px]">
                {viewerDoc.asset ? (
                  <div className="overflow-hidden rounded-[20px] bg-white shadow-2xl">
                    <ProtectedAssetImage
                      token={token}
                      assetId={viewerDoc.asset.id}
                      revision={viewerDoc.asset.updatedAt}
                      alt={viewerDoc.title}
                      unavailableText={t.profile.imageUnavailable}
                      className="aspect-[1.58/1] w-full object-cover"
                    />
                  </div>
                ) : (
                  renderMetadataNoticeCard(viewerDoc.kind)
                )}
              </div>
            </div>

            {/* Slide 2: QR Code */}
            <div className="flex w-full shrink-0 snap-center items-center justify-center px-4">
              <div className="flex w-full max-w-[330px] flex-col items-center justify-center gap-6 rounded-[24px] bg-[#313235] px-6 py-10 shadow-2xl">
                <QrPreview value={qrContent} size={230} showBrandCenter />
              </div>
            </div>
          </div>

          <div className="space-y-2.5 px-4">
            <div className="flex items-center justify-center gap-2">
              <span
                className={`h-2 rounded-full transition-all ${
                  viewerSlide === "card" ? "w-5 bg-[#B3E2CA]" : "w-2 bg-white/30"
                }`}
              />
              <span
                className={`h-2 rounded-full transition-all ${
                  viewerSlide === "qr" ? "w-5 bg-[#B3E2CA]" : "w-2 bg-white/30"
                }`}
              />
            </div>
            {docSections.filter((d) => !d.expired).length > 1 && (
              <div className="flex items-center justify-center gap-2">
                {docSections
                  .filter((d) => !d.expired)
                  .map((docOption) => (
                    <button
                      key={docOption.kind}
                      type="button"
                      onClick={() => {
                        setViewerDoc({
                          kind: docOption.kind,
                          title: docOption.title,
                          asset: docOption.asset,
                        });
                        scrollToSlide("card");
                      }}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        viewerDoc.kind === docOption.kind
                          ? "bg-white text-[#191919]"
                          : "bg-white/10 text-slate-300 hover:bg-white/20"
                      }`}
                    >
                      {docOption.title}
                    </button>
                  ))}
              </div>
            )}
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => scrollToSlide("card")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  viewerSlide === "card"
                    ? "bg-[#B3E2CA] text-[#003820]"
                    : "bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                <CreditCard className="h-3.5 w-3.5" />
                {t.pass.frontSide}
              </button>
              <button
                type="button"
                onClick={() => scrollToSlide("qr")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  viewerSlide === "qr"
                    ? "bg-[#B3E2CA] text-[#003820]"
                    : "bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                <QrCode className="h-3.5 w-3.5" />
                QR Code
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Digital Document Expired popup matching 20_digital_document_expired_popup.png */}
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
  );
}
