"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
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
import { BrandLoader } from "./BrandLoader";
import { ApkAssetIcon } from "./ApkAssetIcon";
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
  const [dark, setDark] = useState(true);
  const [user, setUser] = useState<AeroUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const [isSettingsHash, setIsSettingsHash] = useState(false);
  const [locked, setLocked] = useState(false);
  const [appActive, setAppActive] = useState(true);
  const biometricPromptActiveRef = useRef(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [homeScrolled, setHomeScrolled] = useState(false);
  const [otherScrolled, setOtherScrolled] = useState(false);

  const handleUnlock = useCallback(() => {
    setLocked(false);
  }, []);

  const handleBiometricPromptStateChange = useCallback((active: boolean) => {
    biometricPromptActiveRef.current = active;
  }, []);

  useEffect(() => {
    if (pathname !== "/" && pathname !== "/other") {
      setHomeScrolled(false);
      setOtherScrolled(false);
      return;
    }
    const onScroll = () => {
      setHomeScrolled(pathname === "/" && window.scrollY > 110);
      setOtherScrolled(pathname === "/other" && window.scrollY > 40);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  useEffect(() => {
    const syncHash = () => {
      setIsSettingsHash(window.location.hash === "#settings");
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    window.addEventListener("aerodesk-hash-sync", syncHash);
    return () => {
      window.removeEventListener("hashchange", syncHash);
      window.removeEventListener("aerodesk-hash-sync", syncHash);
    };
  }, [pathname]);

  const isModalRoute =
    pathname === "/notifications" || (pathname === "/other" && isSettingsHash);
  const hasCustomHeader =
    pathname === "/profile" ||
    pathname === "/pass" ||
    pathname === "/locations" ||
    pathname === "/enable-biometrics" ||
    isModalRoute;
  const showMainTabFab =
    !isModalRoute &&
    ["/", "/dashboard", "/family", "/workers", "/other"].includes(pathname);

  useEffect(() => {
    const shown = sessionStorage.getItem("portal_splash_seen") === "1";
    if (shown) {
      setSplashDone(true);
    } else {
      const t = setTimeout(() => {
        sessionStorage.setItem("portal_splash_seen", "1");
        setSplashDone(true);
      }, 650);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("aerodesk_theme");
    const isDark = saved !== "light";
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
      const nextDark = localStorage.getItem("aerodesk_theme") !== "light";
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
      setAppActive(isActive);
      const currentUser = getStoredUser();
      if (!isActive && currentUser?.biometricEnabled && !biometricPromptActiveRef.current) {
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
        appActive={appActive}
        userName={user?.fullName || ""}
        onUnlock={handleUnlock}
        onUsePasswordInstead={handleLogout}
        onPromptStateChange={handleBiometricPromptStateChange}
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

      {/* Brand row matching video header (#00653B green on Home top, #191919 dark when scrolled or on inner tabs) */}
      {!isLoginPage && !hasCustomHeader && isAuthorizedRoute && <header
        className={`sticky top-0 z-20 transition-colors ${
          pathname === "/" && !homeScrolled
            ? "bg-[#00653B] text-white"
            : "bg-white text-[#00653B] dark:bg-[#191919] dark:text-white"
        }`}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          {pathname === "/" && homeScrolled ? (
            <span className="font-ui-oblique text-[19px] font-bold tracking-tight text-[#00653B] dark:text-white">
              {t.nav.overview}
            </span>
          ) : pathname === "/other" ? (
            otherScrolled ? (
              <span className="font-ui-oblique text-[19px] font-bold tracking-tight text-[#00653B] dark:text-white">
                Other Services
              </span>
            ) : (
              <span aria-hidden="true" />
            )
          ) : (
            <Link
              href="/"
              aria-label={t.nav.overview}
              className="flex items-center gap-2 font-bold tracking-tight"
            >
              <BrandHeaderLogos
                variant="header"
                brandName={t.brandName}
                lightOnDarkBackground={pathname === "/"}
              />
            </Link>
          )}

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

          <div className="flex items-center gap-1">
            {user?.role === "admin" && (
              <Link
                href="/admin"
                title={t.nav.admin}
                className={`hidden items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition lg:inline-flex ${
                  pathname === "/admin"
                    ? "bg-white text-[#006B44]"
                    : pathname === "/"
                      ? "bg-white/15 text-white hover:bg-white/25"
                      : "bg-[#006B44]/10 text-[#006B44] hover:bg-[#006B44]/20 dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]"
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                <span>{t.nav.admin}</span>
              </Link>
            )}

            {pathname === "/" && (
              <Link
                href="/dashboard"
                aria-label={t.dashboard.searchByService}
                className={`rounded-xl p-2 transition ${
                  homeScrolled
                    ? "text-[#00653B] hover:bg-emerald-50 dark:text-[#B3E2CA] dark:hover:bg-white/10"
                    : "text-[#B3E2CA] hover:bg-white/15"
                }`}
              >
                <Search className="h-[22px] w-[22px] stroke-[1.6]" />
              </Link>
            )}

            <Link
              href="/other#settings"
              aria-label={t.nav.other}
              className={`rounded-xl p-2 transition ${
                pathname === "/"
                  ? homeScrolled
                    ? "text-[#00653B] hover:bg-emerald-50 dark:text-[#B3E2CA] dark:hover:bg-white/10"
                    : "text-[#B3E2CA] hover:bg-white/15"
                  : "text-[#00653B] hover:bg-emerald-50 dark:text-[#B3E2CA] dark:hover:bg-white/10"
              }`}
            >
              <Settings className="h-[22px] w-[22px] stroke-[1.6]" />
            </Link>

            <Link
              href="/notifications"
              aria-label={t.nav.notifications}
              className={`rounded-xl p-2 transition ${
                pathname === "/notifications"
                  ? "bg-[#006B44] text-white"
                  : pathname === "/"
                    ? homeScrolled
                      ? "text-[#00653B] hover:bg-emerald-50 dark:text-[#B3E2CA] dark:hover:bg-white/10"
                      : "text-[#B3E2CA] hover:bg-white/15"
                    : "text-[#00653B] hover:bg-emerald-50 dark:text-[#B3E2CA] dark:hover:bg-white/10"
              }`}
            >
              <Bell className="h-[22px] w-[22px] stroke-[1.6]" />
            </Link>

            <button
              type="button"
              onClick={toggleLang}
              aria-label="Switch language"
              className="hidden lg:inline-flex items-center gap-1 rounded-xl bg-white/15 px-2.5 py-1.5 text-xs font-semibold transition hover:bg-white/25"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{lang === "en" ? "العربية" : "EN"}</span>
            </button>

            {user?.biometricEnabled && (
              <button
                type="button"
                onClick={() => setLocked(true)}
                title="Lock"
                className="hidden rounded-xl p-2 transition hover:bg-white/15 lg:inline-flex"
              >
                <Lock className="h-4 w-4" />
              </button>
            )}

            {user && (
              <button
                type="button"
                onClick={handleLogout}
                title="Sign Out"
                className="hidden lg:inline-flex items-center gap-1 rounded-xl bg-rose-500/20 px-2.5 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/30"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              className="hidden lg:inline-flex rounded-xl p-2 transition hover:bg-white/15"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>}

      {!splashDone && (
        <BrandLoader
          fullScreen
          label=""
          footerBrand={t.brandName.toUpperCase()}
        />
      )}

      <main
        className={
          isLoginPage
            ? "min-h-screen w-full"
            : "min-h-screen mx-auto max-w-5xl bg-[#F4F6F8] px-4 pb-24 pt-5 dark:bg-[#191919]"
        }
      >
        {canRenderPage ? (
          children
        ) : (
          <BrandLoader fullScreen label={t.login.loadingInfo} />
        )}
      </main>

      {/* Floating Mint Chat FAB across the 5 main tabs matching 06_home_dashboard_top.png */}
      {!isLoginPage && isAuthorizedRoute && showMainTabFab && (
        <Link
          href="/dashboard"
          aria-label={t.home.qaReportTitle}
          className="fixed bottom-[76px] end-4 z-20 flex h-[54px] w-[54px] items-center justify-center rounded-full bg-[#B3E2CA] text-[#151817] shadow-lg transition hover:scale-105 hover:bg-[#9FD8BC]"
        >
          <ApkAssetIcon name="chat_assist.svg" size={26} className="h-[26px] w-[26px] text-[#151817]" />
        </Link>
      )}

      {/* Mobile & web 5-tab bottom navigation bar: Home | Services | Family | Workers | Other */}
      {!isLoginPage && !isModalRoute && isAuthorizedRoute && (
        <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-white/10 dark:bg-[#313235]">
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
                  <span className="font-ui-oblique truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
