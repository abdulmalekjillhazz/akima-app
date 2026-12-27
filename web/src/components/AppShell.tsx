"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import {
  Bell,
  Search,
  Moon,
  Sun,
  Settings,
  Shield,
  LogOut,
  Lock,
  Languages,
} from "lucide-react";
import { getRuntimePlatform } from "@/lib/platform";
import {
  AUTH_CHANGE_EVENT,
  clearAuthSession,
  getStoredUser,
  hydrateFromNativePreferences,
} from "@/lib/storage";
import { clearEncryptedPassVault } from "@/lib/secureCache";
import { syncNativeStatusBar } from "@/lib/native";
import type { AeroUser } from "@/lib/api";
import { BiometricLockGate } from "./BiometricLockGate";
import { useLang } from "./LanguageContext";
import { BrandHeaderLogos } from "./BrandMark";
import {
  NavFamilyIcon,
  NavHomeIcon,
  NavOtherIcon,
  NavServicesIcon,
  NavWorkersIcon,
} from "./PortalIcons";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLoginPage = pathname === "/login";
  const router = useRouter();
  const { lang, toggleLang, t } = useLang();
  const [dark, setDark] = useState(false);
  const [user, setUser] = useState<AeroUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [locked, setLocked] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("aerodesk_theme");
    const isDark = saved === "dark";
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
    void syncNativeStatusBar(isDark);

    const info = getRuntimePlatform();

    const syncUser = () => {
      const nextUser = getStoredUser();
      setUser(nextUser);
      if (!nextUser) setLocked(false);
    };

    void hydrateFromNativePreferences().then(() => {
      const restored = getStoredUser();
      setUser(restored);
      if (info.isNative && restored?.biometricEnabled) {
        setLocked(true);
      }
      setAuthReady(true);
    });

    syncUser();
    const syncTheme = () => {
      const nextDark = localStorage.getItem("aerodesk_theme") === "dark";
      setDark(nextDark);
      document.documentElement.classList.toggle("dark", nextDark);
      void syncNativeStatusBar(nextDark);
    };
    window.addEventListener(AUTH_CHANGE_EVENT, syncUser);
    window.addEventListener("aerodesk-theme-sync", syncTheme);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncUser);
      window.removeEventListener("aerodesk-theme-sync", syncTheme);
    };
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      if (!isLoginPage) router.replace("/login");
      return;
    }
    if (isLoginPage) {
      router.replace(user.role === "admin" ? "/admin" : "/");
      return;
    }
    if (pathname === "/admin" && user.role !== "admin") {
      router.replace("/");
    }
  }, [authReady, isLoginPage, pathname, router, user]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let backHandle: { remove: () => Promise<void> } | undefined;
    let stateHandle: { remove: () => Promise<void> } | undefined;

    void CapApp.addListener("backButton", ({ canGoBack }) => {
      if (pathname !== "/login" && pathname !== "/" && pathname !== "/dashboard" && canGoBack) {
        window.history.back();
        return;
      }
      setShowExitModal(true);
    }).then((h) => {
      backHandle = h;
    });

    void CapApp.addListener("appStateChange", ({ isActive }) => {
      const currentUser = getStoredUser();
      if (!isActive && currentUser?.biometricEnabled) {
        setLocked(true);
      }
    }).then((h) => {
      stateHandle = h;
    });

    return () => {
      void backHandle?.remove();
      void stateHandle?.remove();
    };
  }, [pathname]);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("aerodesk_theme", next ? "dark" : "light");
    void syncNativeStatusBar(next);
  };

  const handleLogout = () => {
    setLocked(false);
    clearAuthSession();
    void clearEncryptedPassVault();
    router.push("/login");
  };

  const OTHER_ROUTES = [
    "/other",
    "/pass",
    "/verify",
    "/locations",
    "/enable-biometrics",
    "/admin",
  ];

  const navItems: {
    href: string;
    label: string;
    bottomIcon: React.ComponentType<{ className?: string }>;
    matchOther: boolean;
  }[] = [
    { href: "/", label: t.nav.overview, bottomIcon: NavHomeIcon, matchOther: false },
    { href: "/dashboard", label: t.nav.dashboard, bottomIcon: NavServicesIcon, matchOther: false },
    { href: "/family", label: t.nav.family, bottomIcon: NavFamilyIcon, matchOther: false },
    { href: "/workers", label: t.nav.workers, bottomIcon: NavWorkersIcon, matchOther: false },
    { href: "/other", label: t.nav.other, bottomIcon: NavOtherIcon, matchOther: true },
  ];

  const isNavActive = (item: (typeof navItems)[number]) =>
    item.matchOther ? OTHER_ROUTES.includes(pathname) : pathname === item.href;
  const isAuthorizedRoute =
    authReady && Boolean(user) && (pathname !== "/admin" || user?.role === "admin");
  const canRenderPage = isLoginPage || isAuthorizedRoute;

  return (
    <div className="min-h-screen bg-[#F4F6F8] text-slate-900 transition-colors dark:bg-[#191919] dark:text-slate-100">
      <BiometricLockGate
        locked={Boolean(locked && user)}
        userName={user?.fullName || ""}
        onUnlock={() => setLocked(false)}
        onUsePasswordInstead={handleLogout}
      />

      {showExitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-white/10 dark:bg-[#242827]">
            <h3 className="text-base font-semibold">{t.common.exitTitle}</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t.common.exitConfirm}
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setShowExitModal(false)}
                className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={() => void CapApp.exitApp()}
                className="flex-1 rounded-xl bg-rose-600 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                {t.common.exit}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Brand row matching video header (#00653B green on Home) */}
      {!isLoginPage && isAuthorizedRoute && <header
        className={`sticky top-0 z-20 ${
          pathname === "/"
            ? "bg-[#00653B] text-white"
            : "bg-white text-[#00653B] dark:bg-[#191919] dark:text-[#B3E2CA]"
        }`}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link
            href="/"
            aria-label={t.nav.overview}
            className="flex items-center gap-2 font-bold tracking-tight"
          >
            <BrandHeaderLogos variant="header" brandName={t.brandName} />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const Icon = item.bottomIcon;
              const active = isNavActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? pathname === "/"
                        ? "bg-white text-[#006B44]"
                        : "bg-[#006B44] text-white dark:bg-[#7DD3AC] dark:text-[#121514]"
                      : pathname === "/"
                        ? "text-white/90 hover:bg-white/10"
                        : "text-slate-600 hover:bg-emerald-50 dark:text-slate-300 dark:hover:bg-white/10"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5">
            <Link
              href="/dashboard"
              aria-label={t.home.serviceSearch}
              className="rounded-xl p-2 text-[#006B44] transition hover:bg-emerald-50 dark:text-[#C6F1E4] dark:hover:bg-white/10"
            >
              <Search className="h-5 w-5 stroke-[1.75]" />
            </Link>

            {user?.role === "admin" && (
              <Link
                href="/admin"
                title={t.nav.admin}
                className={`hidden items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition sm:inline-flex ${
                  pathname === "/admin"
                    ? "bg-[#006B44] text-white"
                    : "bg-[#006B44]/10 text-[#006B44] hover:bg-[#006B44]/20 dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]"
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.nav.admin}</span>
              </Link>
            )}

            <Link
              href="/dashboard"
              aria-label={t.dashboard.searchByService}
              className={`rounded-xl p-2 transition ${
                pathname === "/"
                  ? "text-white hover:bg-white/15"
                  : "text-[#006B44] hover:bg-emerald-50 dark:text-[#C6F1E4] dark:hover:bg-white/10"
              }`}
            >
              <Search className="h-5 w-5 stroke-[1.75]" />
            </Link>

            <Link
              href="/other#settings"
              aria-label={t.nav.other}
              className={`rounded-xl p-2 transition ${
                pathname === "/"
                  ? "text-white hover:bg-white/15"
                  : "text-[#006B44] hover:bg-emerald-50 dark:text-[#C6F1E4] dark:hover:bg-white/10"
              }`}
            >
              <Settings className="h-5 w-5 stroke-[1.75]" />
            </Link>

            <Link
              href="/notifications"
              aria-label={t.nav.notifications}
              className={`rounded-xl p-2 transition ${
                pathname === "/notifications"
                  ? "bg-[#006B44] text-white"
                  : pathname === "/"
                    ? "text-white hover:bg-white/15"
                    : "text-[#006B44] hover:bg-emerald-50 dark:text-[#C6F1E4] dark:hover:bg-white/10"
              }`}
            >
              <Bell className="h-5 w-5 stroke-[1.75]" />
            </Link>

            <button
              type="button"
              onClick={toggleLang}
              aria-label="Switch language"
              className="hidden sm:inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-[#006B44] transition hover:bg-slate-200 dark:bg-white/10 dark:text-[#7DD3AC]"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{lang === "en" ? "العربية" : "EN"}</span>
            </button>

            {user?.biometricEnabled && (
              <button
                type="button"
                onClick={() => setLocked(true)}
                title="Lock"
                className="hidden rounded-xl p-2 text-[#006B44] transition hover:bg-emerald-50 dark:text-[#7DD3AC] dark:hover:bg-white/10 sm:inline-flex"
              >
                <Lock className="h-4 w-4" />
              </button>
            )}

            {user && (
              <button
                type="button"
                onClick={handleLogout}
                title="Sign Out"
                className="hidden sm:inline-flex items-center gap-1 rounded-xl bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              className="hidden sm:inline-flex rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>}

      <main
        className={
          isLoginPage
            ? "min-h-screen w-full"
            : `min-h-screen mx-auto max-w-5xl px-4 pb-24 pt-5 ${
                pathname === "/" || pathname === "/dashboard"
                  ? "bg-white dark:bg-[#191919]"
                  : ""
              }`
        }
      >
        {canRenderPage ? (
          children
        ) : (
          <div
            role="status"
            className="flex min-h-[70vh] items-center justify-center text-sm text-slate-500 dark:text-slate-400"
          >
            {t.common.loading}
          </div>
        )}
      </main>

      {/* Mobile & web 5-tab bottom navigation bar: Home | Services | Family | Workers | Other */}
      {!isLoginPage && isAuthorizedRoute && (
        <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-[#484C50] dark:bg-[#414244]">
          <div className="mx-auto flex max-w-5xl">
            {navItems.map((item) => {
              const active = isNavActive(item);
              const Icon = item.bottomIcon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold transition ${
                    active
                      ? "text-[#00653B] dark:text-[#B3E2CA]"
                      : "text-[#8E969B] hover:text-slate-700 dark:text-[#9FA4A8] dark:hover:text-white"
                  }`}
                >
                  <Icon className="h-6 w-6" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
