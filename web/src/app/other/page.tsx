"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  ChevronRight,
  CreditCard,
  FileCheck2,
  FileText,
  Info,
  Languages,
  LogIn,
  LogOut,
  MapPin,
  Moon,
  Package,
  Pencil,
  Save,
  Search,
  Server,
  Shield,
  SlidersHorizontal,
  Sun,
  UserCheck,
  X,
} from "lucide-react";
import { useLang } from "@/components/LanguageContext";
import { ApkAssetIcon } from "@/components/ApkAssetIcon";
import { clearEncryptedPassVault } from "@/lib/secureCache";
import {
  clearAuthSession,
  getCustomApiUrl,
  getStoredUser,
  setCustomApiUrl,
} from "@/lib/storage";
import type { AeroUser } from "@/lib/api";

export default function OtherPage() {
  const router = useRouter();
  const { lang, toggleLang, t, isRtl } = useLang();
  const [user, setUser] = useState<AeroUser | null>(null);
  const [dark, setDark] = useState(false);
  const [showServerBox, setShowServerBox] = useState(false);
  const [customUrl, setCustomUrl] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);
  const [activeTab, setActiveTab] = useState<"services" | "settings">("services");
  const [serviceSearch, setServiceSearch] = useState("");
  const [showPersonaliseTip, setShowPersonaliseTip] = useState(true);

  useEffect(() => {
    setUser(getStoredUser());
    setDark(localStorage.getItem("aerodesk_theme") === "dark");
    setCustomUrl(getCustomApiUrl() || "");

    const syncHash = () => {
      setActiveTab(window.location.hash === "#settings" ? "settings" : "services");
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  const handleToggleTheme = () => {
    const next = !dark;
    setDark(next);
    localStorage.setItem("aerodesk_theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
    window.dispatchEvent(new Event("aerodesk-theme-sync"));
  };

  const handleLogout = () => {
    clearAuthSession();
    void clearEncryptedPassVault();
    setUser(null);
    router.push("/login");
  };

  const handleSaveServer = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomApiUrl(customUrl);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const toolLinks = [
    ...(user?.role === "admin"
      ? [{
          href: "/admin",
          title: t.other.adminTitle,
          desc: t.other.adminDesc,
          icon: <Shield className="h-5 w-5 stroke-[1.75]" />,
        }]
      : []),
    {
      href: "/profile",
      title: t.other.profileTitle,
      desc: t.other.profileDesc,
      icon: <UserCheck className="h-5 w-5 stroke-[1.75]" />,
    },
    {
      href: "/pass",
      title: t.other.passTitle,
      desc: t.other.passDesc,
      icon: <ApkAssetIcon name="photo_card.svg" size={20} className="h-5 w-5" />,
    },
    {
      href: "/verify",
      title: t.other.verifyTitle,
      desc: t.other.verifyDesc,
      icon: <ApkAssetIcon name="qr_scan.svg" size={20} className="h-5 w-5" />,
    },
    {
      href: "/locations",
      title: t.other.desksTitle,
      desc: t.other.desksDesc,
      icon: <ApkAssetIcon name="kiosk.svg" size={20} className="h-5 w-5" />,
    },
    {
      href: "/notifications",
      title: t.notifications.title,
      desc: t.notifications.subtitle,
      icon: <ApkAssetIcon name="bell.svg" size={20} className="h-5 w-5" />,
    },
    {
      href: "/enable-biometrics",
      title: t.other.biometricsTitle,
      desc: t.other.biometricsDesc,
      icon: <ApkAssetIcon name="fingerprint.svg" size={20} className="h-5 w-5" />,
    },
  ];

  const preferredCatalogue = [
    {
      title: "Manage Appointments",
      href: "/dashboard",
      icon: <CalendarClock className="h-8 w-8 text-[#006B44] dark:text-[#7DD3AC]" />,
    },
    {
      title: "Document Delivery",
      href: "/profile",
      icon: <Package className="h-8 w-8 text-[#006B44] dark:text-[#7DD3AC]" />,
    },
  ];

  const otherCatalogue = [
    {
      title: t.home.qaTravelTitle,
      href: "/locations",
      icon: <ApkAssetIcon name="travel.svg" size={32} className="h-8 w-8" />,
    },
    {
      title: "Manage Authorizations",
      href: "/dashboard",
      icon: <FileCheck2 className="h-8 w-8 text-[#006B44] dark:text-[#7DD3AC]" />,
    },
    {
      title: "Manage Visit Permits",
      href: "/dashboard",
      icon: <FileText className="h-8 w-8 text-[#006B44] dark:text-[#7DD3AC]" />,
    },
    {
      title: t.other.desksTitle,
      href: "/locations",
      icon: <MapPin className="h-8 w-8 text-[#006B44] dark:text-[#7DD3AC]" />,
    },
    {
      title: "Manage Requests",
      href: "/dashboard",
      icon: <FileCheck2 className="h-8 w-8 text-[#006B44] dark:text-[#7DD3AC]" />,
    },
    {
      title: "Certificate Services",
      href: "/dashboard",
      icon: <ApkAssetIcon name="newborn.svg" size={32} className="h-8 w-8" />,
    },
    {
      title: "Company Payments",
      href: "/dashboard",
      icon: <CreditCard className="h-8 w-8 text-[#006B44] dark:text-[#7DD3AC]" />,
    },
    {
      title: "Resident ID Requests",
      href: "/profile",
      icon: <ApkAssetIcon name="card.svg" size={32} className="h-8 w-8" />,
    },
  ];

  const q = serviceSearch.trim().toLocaleLowerCase();
  const filteredPreferred = preferredCatalogue.filter((item) =>
    item.title.toLocaleLowerCase().includes(q),
  );
  const filteredOther = otherCatalogue.filter((item) =>
    item.title.toLocaleLowerCase().includes(q),
  );

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Switcher matching video 02:00–02:06 Other Services + Settings Gear */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          {activeTab === "services" ? "Other Services" : t.other.preferencesGroup}
        </h1>
        <div className="flex rounded-xl bg-white p-1 shadow-xs dark:bg-[#313235]">
          <button
            type="button"
            onClick={() => setActiveTab("services")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === "services"
                ? "bg-[#00653B] text-white dark:bg-[#B3E2CA] dark:text-[#003820]"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            Other Services
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === "settings"
                ? "bg-[#00653B] text-white dark:bg-[#B3E2CA] dark:text-[#003820]"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Settings
          </button>
        </div>
      </div>

      {activeTab === "services" ? (
        <div className="space-y-4">
          <label className="flex h-12 items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 text-slate-500 shadow-[0_1px_4px_rgba(0,0,0,0.03)] dark:border-[#484C50] dark:bg-[#313235] dark:text-slate-300">
            <Search className="h-5 w-5 shrink-0 text-[#00653B] dark:text-[#B3E2CA]" />
            <input
              type="search"
              value={serviceSearch}
              onChange={(e) => setServiceSearch(e.target.value)}
              placeholder={t.dashboard.searchByService}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
            />
          </label>

          {showPersonaliseTip && (
            <div className="relative rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-[#484C50] dark:bg-[#313235]">
              <button
                type="button"
                onClick={() => setShowPersonaliseTip(false)}
                aria-label="Dismiss"
                className="absolute end-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="flex items-start gap-3 pe-8">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-50 text-[#2581C4] dark:bg-sky-950/60 dark:text-sky-300">
                  <Info className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    Personalise your Space
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-300">
                    Take control of your service lineup by selecting the order that suits you best.
                  </p>
                </div>
              </div>
            </div>
          )}

          {filteredPreferred.length > 0 && (
            <section className="quick-access-arches -mx-4 bg-[#00653B] px-4 py-4">
              <h2 className="mb-3 text-[16px] font-bold text-white">Preferred Services</h2>
              <div className="grid grid-cols-2 gap-3">
                {filteredPreferred.map((item) => (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="flex min-h-[114px] flex-col justify-between rounded-2xl bg-white p-4 shadow-sm transition hover:ring-2 hover:ring-white/40 dark:bg-[#313235]"
                  >
                    <div>{item.icon}</div>
                    <div className="text-[13.5px] font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <div className="grid grid-cols-2 gap-3">
            {filteredOther.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="flex min-h-[114px] flex-col justify-between rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_4px_rgba(0,0,0,0.04)] transition hover:ring-2 hover:ring-[#00653B]/20 dark:border-[#484C50] dark:bg-[#313235]"
              >
                <div>{item.icon}</div>
                <div className="text-[13.5px] font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </div>
              </Link>
            ))}
          </div>

          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006B44] hover:underline dark:text-[#7DD3AC]"
            >
              <Pencil className="h-3.5 w-3.5" />
              Personalise Space &amp; Settings
            </button>
          </div>
        </div>
      ) : (
        <>
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200">
          {t.other.toolsGroup}
        </h2>
        <div className="divide-y divide-slate-100 rounded-2xl bg-white shadow-[0_1px_4px_rgba(0,0,0,0.04)] dark:divide-white/10 dark:bg-[#242827]">
          {toolLinks.map((item) => {
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-between gap-3 p-4 transition hover:bg-emerald-50/40 dark:hover:bg-white/5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#006B44]/10 text-[#006B44] dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]">
                    {item.icon}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                  </div>
                </div>
                <ChevronRight
                  className={`h-4 w-4 shrink-0 text-slate-400 ${isRtl ? "rotate-180" : ""}`}
                />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200">
          {t.other.preferencesGroup}
        </h2>
        <div className="divide-y divide-slate-100 rounded-2xl bg-white shadow-[0_1px_4px_rgba(0,0,0,0.04)] dark:divide-white/10 dark:bg-[#242827]">
          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#006B44]/10 text-[#006B44] dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]">
                <Languages className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold">{t.other.languageLabel}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === "en" ? "English (LTR)" : "العربية (RTL)"}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleLang}
              className="rounded-xl bg-[#006B44]/10 px-3.5 py-2 text-xs font-semibold text-[#006B44] hover:bg-[#006B44]/20 dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]"
            >
              {t.other.switchLangBtn}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#006B44]/10 text-[#006B44] dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]">
                {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </div>
              <div>
                <div className="text-sm font-semibold">{t.other.appearanceLabel}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {dark ? t.other.darkModeOn : t.other.lightModeOn}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleTheme}
              className="rounded-xl bg-[#006B44]/10 px-3.5 py-2 text-xs font-semibold text-[#006B44] hover:bg-[#006B44]/20 dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]"
            >
              {dark ? t.other.lightModeOn : t.other.darkModeOn}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#006B44]/10 text-[#006B44] dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold">
                  {user ? user.fullName : t.other.guestLabel}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {user ? `${t.other.accountLabel} • ${user.passCode}` : t.dashboard.signInDesc}
                </div>
              </div>
            </div>

            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                {t.other.signOutBtn}
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#006B44] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#005536]"
              >
                <LogIn className="h-3.5 w-3.5" />
                {t.nav.signIn}
              </Link>
            )}
          </div>

          <div className="p-4">
            <button
              type="button"
              onClick={() => setShowServerBox((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              <span className="inline-flex items-center gap-2">
                <Server className="h-3.5 w-3.5" />
                {t.other.serverConfigBtn}
              </span>
              <ChevronRight
                className={`h-3.5 w-3.5 transition ${
                  showServerBox ? "rotate-90" : isRtl ? "rotate-180" : ""
                }`}
              />
            </button>

            {showServerBox && (
              <form onSubmit={handleSaveServer} className="mt-3 flex flex-wrap gap-2">
                <input
                  type="url"
                  dir="ltr"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder={t.other.serverConfigPlaceholder}
                  className="min-w-[200px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#006B44] dark:border-white/10 dark:bg-[#171A19]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#006B44] px-3 py-2 text-xs font-semibold text-white hover:bg-[#005536]"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savedNotice ? t.common.verified : t.common.saveAndTest}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
        </>
      )}
    </div>
  );
}
