"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckSquare,
  FileCheck2,
  Landmark,
  Layers,
  LogIn,
  Pencil,
  Search,
  Shield,
  UserRound,
  X,
} from "lucide-react";
import { useLang } from "@/components/LanguageContext";
import { ApkAssetIcon } from "@/components/ApkAssetIcon";
import { SolidInfoBadge } from "@/components/PortalIcons";
import { ProtectedAssetImage } from "@/components/ProtectedAssetImage";
import { clearEncryptedPassVault } from "@/lib/secureCache";
import {
  clearAuthSession,
  getAuthToken,
  getStoredUser,
  updateStoredUser,
} from "@/lib/storage";
import {
  fetchMyAssets,
  updateBiometricPreference,
  type AeroUser,
  type UserAssetItem,
} from "@/lib/api";

function SettingsToggle({
  checked,
  disabled,
  onToggle,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition ${
        checked
          ? "border-[#B3E2CA] bg-[#B3E2CA]"
          : "border-[#9FA4A8] bg-[#3A3B3E]"
      } disabled:opacity-60`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full transition ${
          checked
            ? "translate-x-[22px] bg-[#191919]"
            : "translate-x-1 bg-[#6B7075]"
        }`}
      />
    </button>
  );
}

function AuthorizationsIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <rect x="4" y="10" width="12" height="12" rx="2.5" />
      <path d="m7.5 16 2 2 3.5-4" />
      <rect x="12" y="4" width="12" height="12" rx="2.5" fill="var(--card-surface, #313235)" />
      <path d="m16 8 4 4m0-4-4 4" />
    </svg>
  );
}

function FurijatIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <path d="M16 4c-3.5 3.5-5 8-3.5 13.5 1.2 4.5 4.5 7 9.5 8.5-4 1.5-8.5 1-11.5-2-3.5-3.5-4-9.5-1-14.5C11 6.5 13.5 5 16 4Z" fill="#16A34A" />
      <path d="M23 7c-3 4-3.5 9-1.5 13.5 1.5 3.5 4 5.5 6.5 6.5-3.5 1-7.5 0-10-3-3-3.5-3-9 .5-13.5C20 8.5 21.5 7.5 23 7Z" fill="#D97706" />
      <circle cx="19" cy="7.5" r="2.6" fill="#FACC15" />
    </svg>
  );
}

function EhsanIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <path d="M16 6c2 3 2 6.5 0 9.5-2-3-2-6.5 0-9.5Z" fill="#34D399" />
      <path d="M9.5 10c3 1.5 5.2 4 6 7-3.2-.5-5.6-2.8-6-7Z" fill="#10B981" />
      <path d="M22.5 10c-.4 4.2-2.8 6.5-6 7 .8-3 3-5.5 6-7Z" fill="#0EA5E9" />
      <path d="M6.5 16.5c3.2.5 5.8 2.2 7.5 5-3.2.5-6-1.4-7.5-5Z" fill="#0284C7" />
      <path d="M25.5 16.5c-1.5 3.6-4.3 5.5-7.5 5 1.7-2.8 4.3-4.5 7.5-5Z" fill="#0D9488" />
      <text x="16" y="28" textAnchor="middle" fill="#0EA5E9" fontSize="6.5" fontWeight="700">إحسان</text>
    </svg>
  );
}

function RadioDot({ selected }: { selected: boolean }) {
  return (
    <span
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
        selected
          ? "border-[#B3E2CA]"
          : "border-[#9FA4A8]"
      }`}
    >
      {selected ? (
        <span className="h-2.5 w-2.5 rounded-full bg-[#B3E2CA]" />
      ) : null}
    </span>
  );
}

export default function OtherPage() {
  const router = useRouter();
  const { lang, setLang, t } = useLang();
  const [user, setUser] = useState<AeroUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [profilePhoto, setProfilePhoto] = useState<UserAssetItem | null>(null);
  const [dark, setDark] = useState(true);
  const [activeTab, setActiveTab] = useState<"services" | "settings">("services");
  const [serviceSearch, setServiceSearch] = useState("");
  const [showPersonaliseTip, setShowPersonaliseTip] = useState(true);
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [blurImages, setBlurImages] = useState(false);
  const [calendarMode, setCalendarMode] = useState<"gregorian" | "hijri">("gregorian");
  const [settingsNotice, setSettingsNotice] = useState<string | null>(null);

  useEffect(() => {
    const storedUser = getStoredUser();
    const authToken = getAuthToken();
    setUser(storedUser);
    setToken(authToken);
    setDark(localStorage.getItem("aerodesk_theme") !== "light");
    setBlurImages(localStorage.getItem("aerodesk_blur_images") === "1");
    setCalendarMode(localStorage.getItem("aerodesk_calendar") === "hijri" ? "hijri" : "gregorian");

    if (authToken) {
      void fetchMyAssets(authToken)
        .then((res) => {
          const photo = res.items.find((a) => a.kind === "profile-photo") || null;
          setProfilePhoto(photo);
        })
        .catch(() => undefined);
    }

    const syncHash = () => {
      setActiveTab(window.location.hash === "#settings" ? "settings" : "services");
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  const switchTab = (next: "services" | "settings") => {
    window.location.hash = next === "settings" ? "settings" : "";
    setActiveTab(next);
    window.dispatchEvent(new Event("aerodesk-hash-sync"));
  };

  const handleToggleTheme = () => {
    const next = !dark;
    setDark(next);
    localStorage.setItem("aerodesk_theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
    window.dispatchEvent(new Event("aerodesk-theme-sync"));
  };

  const handleToggleBiometric = async () => {
    if (!user || !token) return;
    setBiometricBusy(true);
    try {
      const nextEnabled = !user.biometricEnabled;
      const res = await updateBiometricPreference(token, nextEnabled);
      setUser(res.user);
      updateStoredUser(res.user);
    } finally {
      setBiometricBusy(false);
    }
  };

  const handleToggleBlurImages = () => {
    const next = !blurImages;
    setBlurImages(next);
    localStorage.setItem("aerodesk_blur_images", next ? "1" : "0");
  };

  const handleCalendarChange = (next: "gregorian" | "hijri") => {
    setCalendarMode(next);
    localStorage.setItem("aerodesk_calendar", next);
  };

  const handleLogout = () => {
    clearAuthSession();
    void clearEncryptedPassVault();
    setUser(null);
    router.push("/login");
  };

  const preferredCatalogue = [
    {
      title: "Manage Appointments",
      href: "/dashboard",
      icon: <ApkAssetIcon name="history.svg" size={32} className="h-8 w-8" />,
    },
    {
      title: "Document Delivery",
      href: "/profile",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-8 w-8 text-[#00653B] dark:text-[#B3E2CA]">
          <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
          <path d="M12 12 4 7.5M12 12l8-4.5M12 12v9M8 5.25l8 4.5" />
        </svg>
      ),
    },
  ];

  const otherCatalogue: {
    title: string;
    href: string;
    icon: React.ReactNode;
    hasStackBadge?: boolean;
  }[] = [
    {
      title: t.home.qaTravelTitle,
      href: "/locations",
      icon: <ApkAssetIcon name="travel.svg" size={32} className="h-8 w-8" />,
    },
    {
      title: "Manage Authorizations",
      href: "/dashboard",
      icon: <AuthorizationsIcon className="h-8 w-8 text-[#00653B] dark:text-[#B3E2CA]" />,
    },
    {
      title: "Donate with Furijat",
      href: "/dashboard",
      icon: <FurijatIcon className="h-8 w-8" />,
    },
    {
      title: "Donate with Ehsan",
      href: "/dashboard",
      icon: <EhsanIcon className="h-8 w-8" />,
    },
    {
      title: "Manage Visit Visa",
      href: "/profile",
      icon: <ApkAssetIcon name="report_accident.svg" size={32} className="h-8 w-8" />,
    },
    {
      title: "Absher Activation Sites",
      href: "/locations",
      icon: <ApkAssetIcon name="kiosk.svg" size={32} className="h-8 w-8" />,
    },
    {
      title: "Manage Qabul Requests",
      href: "/dashboard",
      icon: <FileCheck2 className="h-8 w-8 stroke-[1.5] text-[#00653B] dark:text-[#B3E2CA]" />,
    },
    {
      title: "Birth Certificates Services",
      href: "/dashboard",
      icon: <ApkAssetIcon name="newborn.svg" size={32} className="h-8 w-8" />,
      hasStackBadge: true,
    },
    {
      title: "Death Certificates Services",
      href: "/dashboard",
      icon: <CheckSquare className="h-8 w-8 stroke-[1.5] text-[#00653B] dark:text-[#B3E2CA]" />,
      hasStackBadge: true,
    },
    {
      title: "Government Payments",
      href: "/dashboard",
      icon: <Landmark className="h-8 w-8 stroke-[1.5] text-[#00653B] dark:text-[#B3E2CA]" />,
    },
    {
      title: "Resident ID Requests",
      href: "/profile",
      icon: <ApkAssetIcon name="card.svg" size={32} className="h-8 w-8" />,
    },
    {
      title: "Border Number Inquiry",
      href: "/profile",
      icon: <ApkAssetIcon name="kiosk.svg" size={32} className="h-8 w-8" />,
    },
  ];

  const q = serviceSearch.trim().toLocaleLowerCase();
  const filteredPreferred = preferredCatalogue.filter((item) =>
    item.title.toLocaleLowerCase().includes(q),
  );
  const filteredOther = otherCatalogue.filter((item) =>
    item.title.toLocaleLowerCase().includes(q),
  );

  if (activeTab === "settings") {
    const supportLinks: { label: string; href: string }[] = [
      ...(user?.role === "admin"
        ? [{ label: t.other.adminTitle, href: "/admin" }]
        : []),
      { label: "Support Center", href: "/locations" },
      { label: "App Services Guide", href: "/dashboard" },
      { label: "Accessibility Guide", href: "/other" },
      { label: "Live Chat", href: "/dashboard" },
      { label: "FAQs", href: "/other" },
      { label: "Privacy Policy", href: "/profile" },
    ];

    return (
      <div className="mx-auto max-w-lg space-y-5 pb-8">
        {/* Video 01:09–01:23 Full-screen X Settings Header */}
        <div className="sticky top-0 z-20 -mx-4 -mt-5 flex items-center gap-3 bg-[#F4F6F8] px-4 py-3.5 text-slate-900 dark:bg-[#191919] dark:text-white">
          <button
            type="button"
            onClick={() => switchTab("services")}
            aria-label="Close Settings"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#00653B] hover:bg-black/5 dark:text-[#B3E2CA] dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
          <h1 className="font-ui-oblique text-[18px] font-bold">Settings</h1>
        </div>

        {/* ACCOUNT DETAILS */}
        <section className="space-y-2">
          <h2 className="font-ui-oblique px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            ACCOUNT DETAILS
          </h2>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-[16px] bg-white shadow-sm dark:divide-white/10 dark:bg-[#313235]">
            <Link
              href="/profile"
              className="flex items-center gap-3.5 px-4 py-3.5 transition hover:bg-slate-50 dark:hover:bg-white/5"
            >
              {profilePhoto && token ? (
                <ProtectedAssetImage
                  token={token}
                  assetId={profilePhoto.id}
                  revision={profilePhoto.updatedAt}
                  alt={user?.fullName || t.home.profilePhoto}
                  unavailableText={t.home.profilePhotoUnavailable}
                  className="h-12 w-12 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#DFF0E7] text-[#00653B] dark:bg-[#191919] dark:text-[#B3E2CA]">
                  <UserRound className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-extrabold uppercase tracking-wide text-slate-900 dark:text-white">
                  {user ? user.fullName : t.other.guestLabel}
                </div>
                <div dir="ltr" className="font-ui-oblique mt-0.5 text-xs text-slate-500 dark:text-slate-300">
                  {user ? `${t.home.idNoLabel}: ${user.userId || user.passCode}` : t.dashboard.signInDesc}
                </div>
              </div>
            </Link>

            <Link
              href="/enable-biometrics"
              className="font-ui-oblique block px-4 py-3.5 text-[14px] font-semibold text-slate-900 transition hover:bg-slate-50 dark:text-white dark:hover:bg-white/5"
            >
              {t.other.biometricsTitle}
            </Link>
          </div>
        </section>

        {/* PRIVACY AND SECURITY */}
        <section className="space-y-2">
          <h2 className="font-ui-oblique px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            PRIVACY AND SECURITY
          </h2>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-[16px] bg-white shadow-sm dark:divide-white/10 dark:bg-[#313235]">
            <Link
              href="/notifications"
              className="font-ui-oblique block px-4 py-3.5 text-[14px] font-semibold text-slate-900 transition hover:bg-slate-50 dark:text-white dark:hover:bg-white/5"
            >
              Notification Management
            </Link>

            <div className="space-y-2 px-4 py-3.5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-ui-oblique text-[14px] font-semibold text-slate-900 dark:text-white">
                  Use Biometrics
                </span>
                <SettingsToggle
                  checked={Boolean(user?.biometricEnabled)}
                  disabled={biometricBusy || !user}
                  onToggle={() => void handleToggleBiometric()}
                  label="Use Biometrics"
                />
              </div>
              <p className="font-ui-oblique text-[12px] leading-relaxed text-slate-500 dark:text-slate-300">
                Biometrics are required to access your Digital Documents and {t.other.biometricsTitle} while logged out, and allows you to stay logged in for longer.
              </p>
            </div>

            <div className="space-y-2 px-4 py-3.5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-ui-oblique text-[14px] font-semibold text-slate-900 dark:text-white">
                  Blur Images
                </span>
                <SettingsToggle
                  checked={blurImages}
                  onToggle={handleToggleBlurImages}
                  label="Blur Images"
                />
              </div>
              <p className="font-ui-oblique text-[12px] leading-relaxed text-slate-500 dark:text-slate-300">
                All images for woman will be blurred and not fully visible.
              </p>
            </div>
          </div>
        </section>

        {/* PREFERENCES */}
        <section className="space-y-3">
          <h2 className="font-ui-oblique px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            PREFERENCES
          </h2>

          <div className="divide-y divide-slate-100 overflow-hidden rounded-[16px] bg-white shadow-sm dark:divide-white/10 dark:bg-[#313235]">
            <div className="font-ui-oblique px-4 py-3.5 text-[14px] font-bold text-slate-900 dark:text-white">
              Language
            </div>
            <button
              type="button"
              onClick={() => setLang("ar")}
              className="flex w-full items-center justify-between px-4 py-3.5 text-start transition hover:bg-slate-50 dark:hover:bg-white/5"
            >
              <span className="text-[14px] font-semibold text-slate-900 dark:text-white">عربي</span>
              <RadioDot selected={lang === "ar"} />
            </button>
            <button
              type="button"
              onClick={() => setLang("en")}
              className="flex w-full items-center justify-between px-4 py-3.5 text-start transition hover:bg-slate-50 dark:hover:bg-white/5"
            >
              <span className="font-ui-oblique text-[14px] font-semibold text-slate-900 dark:text-white">English</span>
              <RadioDot selected={lang === "en"} />
            </button>
          </div>

          <div className="divide-y divide-slate-100 overflow-hidden rounded-[16px] bg-white shadow-sm dark:divide-white/10 dark:bg-[#313235]">
            <div className="px-4 py-3.5">
              <div className="font-ui-oblique text-[14px] font-bold text-slate-900 dark:text-white">
                Calendar
              </div>
              <p className="font-ui-oblique mt-1 text-[12px] text-slate-500 dark:text-slate-300">
                Where possible, all dates will be displayed as{" "}
                {calendarMode === "gregorian" ? "Gregorian" : "Hijri"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCalendarChange("gregorian")}
              className="flex w-full items-center justify-between px-4 py-3.5 text-start transition hover:bg-slate-50 dark:hover:bg-white/5"
            >
              <span className="font-ui-oblique text-[14px] font-semibold text-slate-900 dark:text-white">
                Gregorian
              </span>
              <RadioDot selected={calendarMode === "gregorian"} />
            </button>
            <button
              type="button"
              onClick={() => handleCalendarChange("hijri")}
              className="flex w-full items-center justify-between px-4 py-3.5 text-start transition hover:bg-slate-50 dark:hover:bg-white/5"
            >
              <span className="font-ui-oblique text-[14px] font-semibold text-slate-900 dark:text-white">
                Hijri
              </span>
              <RadioDot selected={calendarMode === "hijri"} />
            </button>
          </div>

          <div className="overflow-hidden rounded-[16px] bg-white shadow-sm dark:bg-[#313235]">
            <div className="flex items-center justify-between gap-3 px-4 py-3.5">
              <div>
                <div className="font-ui-oblique text-[14px] font-semibold text-slate-900 dark:text-white">
                  {t.other.appearanceLabel}
                </div>
                <div className="font-ui-oblique text-[11.5px] text-slate-500 dark:text-slate-300">
                  {dark ? t.other.darkModeOn : t.other.lightModeOn}
                </div>
              </div>
              <SettingsToggle
                checked={dark}
                onToggle={handleToggleTheme}
                label={t.other.appearanceLabel}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSettingsNotice("Digital Identity removal requires administrator approval.")}
            className="font-ui-oblique block w-full rounded-[16px] bg-white px-4 py-3.5 text-start text-[14px] font-semibold text-slate-900 shadow-sm transition hover:bg-slate-50 dark:bg-[#313235] dark:text-white dark:hover:bg-white/5"
          >
            Delete Your Digital Identity
          </button>

          {settingsNotice && (
            <div className="rounded-xl bg-[#DFF0E7] px-3.5 py-2.5 text-xs text-[#00653B] dark:bg-[#313235] dark:text-[#B3E2CA]">
              {settingsNotice}
            </div>
          )}
        </section>

        {/* SUPPORT */}
        <section className="space-y-2">
          <h2 className="font-ui-oblique px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            SUPPORT
          </h2>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-[16px] bg-white shadow-sm dark:divide-white/10 dark:bg-[#313235]">
            {supportLinks.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="flex items-center justify-between px-4 py-3.5 text-start transition hover:bg-slate-50 dark:hover:bg-white/5"
              >
                <span className="font-ui-oblique flex items-center gap-2 text-[14px] font-semibold text-slate-900 dark:text-white">
                  {item.href === "/admin" && <Shield className="h-4 w-4 text-[#00653B] dark:text-[#B3E2CA]" />}
                  {item.label}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Bottom Log Out button matching 15_settings_bottom.png */}
        <div className="pt-1">
          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="font-ui-oblique flex h-[50px] w-full items-center justify-center rounded-[14px] border border-[#00653B] bg-transparent text-[15px] font-semibold text-[#00653B] transition hover:bg-[#00653B]/10 dark:border-[#B3E2CA] dark:text-[#B3E2CA] dark:hover:bg-white/5"
            >
              Log Out
            </button>
          ) : (
            <Link
              href="/login"
              className="font-ui-oblique flex h-[50px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#00653B] text-[15px] font-semibold text-white shadow-sm dark:bg-[#B3E2CA] dark:text-[#003820]"
            >
              <LogIn className="h-4 w-4" />
              {t.nav.signIn}
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <div className="space-y-4">
        <div className="pt-1">
          <h1 className="text-[24px] font-extrabold tracking-tight text-slate-900 dark:text-white">
            Other Services
          </h1>
        </div>

        <label className="flex h-12 items-center gap-3 rounded-full bg-[#E9ECEF] px-4 text-slate-600 dark:bg-[#494B4E] dark:text-slate-200">
          <Search className="h-5 w-5 shrink-0 text-slate-500 dark:text-slate-200" />
          <input
            type="search"
            value={serviceSearch}
            onChange={(e) => setServiceSearch(e.target.value)}
            placeholder={t.dashboard.searchByService}
            className="font-ui-oblique min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-500 dark:placeholder:text-slate-300"
          />
        </label>

        {showPersonaliseTip && (
          <div className="rounded-[16px] border border-slate-200/80 border-s-4 border-s-[#60A5FA] bg-white p-4 shadow-sm dark:border-[#484C50] dark:border-s-[#60A5FA] dark:bg-[#313235]">
            <div className="flex items-start gap-3.5">
              <SolidInfoBadge className="h-9 w-9 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="font-ui-oblique text-[14.5px] font-bold text-slate-900 dark:text-white">
                  Personalise your Space
                </div>
                <p className="font-ui-oblique mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-200">
                  Take control of your service lineup by selecting the order that suits you best
                </p>
                <div className="mt-3 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => switchTab("settings")}
                    className="font-ui-oblique text-[13px] font-semibold text-[#00653B] hover:underline dark:text-[#B3E2CA]"
                  >
                    Personalise Space
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPersonaliseTip(false)}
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

        {filteredPreferred.length > 0 && (
          <section className="relative -mx-4 overflow-hidden bg-[#00653B] px-4 py-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/absher/images/header_pattern.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 h-52 w-56 select-none object-cover object-left-top opacity-[0.14] brightness-0 invert"
            />
            <div className="relative z-10 mx-auto max-w-lg">
              <h2 className="mb-3.5 text-[18px] font-extrabold text-white">Preferred Services</h2>
              <div className="grid grid-cols-2 gap-3.5">
                {filteredPreferred.map((item) => (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="flex min-h-[116px] flex-col justify-between rounded-[16px] bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.12)] transition hover:ring-2 hover:ring-white/40 dark:bg-[#313235]"
                  >
                    <div className="text-[#00653B] dark:text-[#B3E2CA]">{item.icon}</div>
                    <div className="font-ui-oblique text-[13.5px] font-semibold leading-snug text-slate-900 dark:text-white">
                      {item.title}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        <div className="grid grid-cols-2 gap-3.5">
          {filteredOther.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="relative flex min-h-[116px] flex-col justify-between overflow-hidden rounded-[16px] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition hover:ring-2 hover:ring-[#00653B]/20 dark:bg-[#313235]"
            >
              {item.hasStackBadge && (
                <span className="absolute end-0 top-4 flex h-8 w-11 items-center justify-center rounded-s-full bg-slate-200/80 text-slate-600 dark:bg-[#494B4E] dark:text-slate-200">
                  <Layers className="h-4 w-4" />
                </span>
              )}
              <div className="text-[#00653B] dark:text-[#B3E2CA]">{item.icon}</div>
              <div className="font-ui-oblique text-[13.5px] font-semibold leading-snug text-slate-900 dark:text-white">
                {item.title}
              </div>
            </Link>
          ))}
        </div>

        <div className="flex justify-center pt-2 pb-4">
          <button
            type="button"
            onClick={() => switchTab("settings")}
            className="font-ui-oblique inline-flex items-center gap-2 text-xs font-semibold text-[#00653B] hover:underline dark:text-[#B3E2CA]"
          >
            <Pencil className="h-3.5 w-3.5" />
            Personalise Space
          </button>
        </div>
      </div>
    </div>
  );
}
