"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  Check,
  Eye,
  EyeOff,
  Languages,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Search,
  Settings,
  User,
  X,
} from "lucide-react";
import { BrandHeaderLogos, BrandMarkIcon } from "@/components/BrandMark";
import { BrandLoader } from "@/components/BrandLoader";
import { ApkAssetIcon } from "@/components/ApkAssetIcon";
import { SolidInfoBadge } from "@/components/PortalIcons";
import {
  loginUser,
  resendOtp,
  verifyOtp,
  type OtpChallengeResponse,
} from "@/lib/api";
import { saveAuthSession } from "@/lib/storage";
import { triggerOtpLocalNotification } from "@/lib/native";
import { useLang } from "@/components/LanguageContext";

function generateVisualCode(): string {
  return String(1000 + Math.floor(Math.random() * 9000));
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function NafathWordmarkIcon({ className = "h-6 w-auto" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 86 38"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* ذ */}
      <path
        d="M5 19h11c1.6 0 2.6 1 2.6 2.6v4.8c0 1.8-1 2.9-2.8 2.9H4.8"
        stroke="#2ED1B2"
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="13.5" cy="10.5" r="2.7" fill="#2ED1B2" />
      {/* ا */}
      <path
        d="M27.5 7v22"
        stroke="#2ED1B2"
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      {/* ف */}
      <path
        d="M56 29H37.5c-1.8 0-3-1.2-3-3v-3.5c0-3.2 2.4-5.4 5.8-5.4h2.2c2.5 0 4.3 1.8 4.3 4.2v4.7"
        stroke="#2ED1B2"
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="40.5" cy="10.5" r="2.7" fill="#2ED1B2" />
      {/* ن */}
      <path
        d="M56 29h14.5c2.2 0 3.5-1.3 3.5-3.5V18"
        stroke="#2ED1B2"
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="67.5" cy="10.5" r="2.7" fill="#2ED1B2" />
    </svg>
  );
}

function NicStarburstIcon({ className = "h-5 w-5" }: { className?: string }) {
  const rays = 12;
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      {Array.from({ length: rays }).map((_, idx) => {
        const angle = (idx * 2 * Math.PI) / rays;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        return (
          <g key={idx}>
            <circle cx={12 + cos * 3.8} cy={12 + sin * 3.8} r="0.75" fill="#7DD3AC" />
            <circle cx={12 + cos * 6.5} cy={12 + sin * 6.5} r="0.75" fill="#22C55E" />
            <circle cx={12 + cos * 9.3} cy={12 + sin * 9.3} r="0.7" fill="#38BDF8" />
          </g>
        );
      })}
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { lang, setLang, t, isRtl } = useLang();
  const [view, setView] = useState<"gateway" | "public-services" | "nafath-error" | "form">(
    "gateway",
  );
  const [transitioning, setTransitioning] = useState(false);
  const [publicSearch, setPublicSearch] = useState("");
  const [selectedPublicService, setSelectedPublicService] = useState<{
    title: string;
    desc: string;
  } | null>(null);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [captchaCode, setCaptchaCode] = useState("1506");
  const [captchaInput, setCaptchaInput] = useState("");
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [showCaptcha, setShowCaptcha] = useState(false);
  const [otp, setOtp] = useState("");
  const [challenge, setChallenge] = useState<OtpChallengeResponse | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [smsConsentOpen, setSmsConsentOpen] = useState(false);
  const [smsBannerVisible, setSmsBannerVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [gatewaySettingsOpen, setGatewaySettingsOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    setCaptchaCode(generateVisualCode());
    setDarkMode(localStorage.getItem("aerodesk_theme") !== "light");
  }, []);

  const setThemeMode = (nextDark: boolean) => {
    setDarkMode(nextDark);
    localStorage.setItem("aerodesk_theme", nextDark ? "dark" : "light");
    document.documentElement.classList.toggle("dark", nextDark);
    window.dispatchEvent(new Event("aerodesk-theme-sync"));
  };

  useEffect(() => {
    if (!challenge) {
      setSmsConsentOpen(false);
      setSmsBannerVisible(false);
      return;
    }
    setSecondsLeft(challenge.expiresInSeconds || 300);
    if (!challenge.devOtp) {
      setSmsConsentOpen(false);
      setSmsBannerVisible(false);
      return;
    }
    setSmsBannerVisible(true);
    void triggerOtpLocalNotification({
      code: challenge.devOtp,
      maskedPhone: challenge.maskedPhone || "+966 5* *** *482",
      referenceId: challenge.referenceId,
    });
    const popupTimer = setTimeout(() => {
      setSmsConsentOpen(true);
    }, 650);
    return () => clearTimeout(popupTimer);
  }, [challenge]);

  useEffect(() => {
    if (!challenge || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [challenge, secondsLeft]);

  const enterCredentialsForm = () => {
    setSelectedPublicService(null);
    setError(null);
    setInfo(null);
    setTransitioning(true);
    setTimeout(() => {
      setTransitioning(false);
      setView("form");
    }, 420);
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (showCaptcha && captchaInput.trim() !== captchaCode) {
      setError("Security verification code does not match. Please try again.");
      setCaptchaCode(generateVisualCode());
      setCaptchaInput("");
      return;
    }
    setLoading(true);
    try {
      const res = await loginUser({ identifier, password });
      setFailedAttempts(0);
      setShowCaptcha(false);
      setCaptchaInput("");
      if (!res.requiresOtp) {
        saveAuthSession(res.token, res.user, rememberMe);
        router.push(res.user.role === "admin" ? "/admin" : "/");
        return;
      }
      setTransitioning(true);
      setTimeout(() => {
        setTransitioning(false);
        setChallenge(res);
        setOtp("");
        setInfo(res.message);
      }, 380);
    } catch (err) {
      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);
      if (nextAttempts >= 2) {
        setShowCaptcha(true);
        setCaptchaCode(generateVisualCode());
        setCaptchaInput("");
      }
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const submitOtpCode = async (codeToVerify: string) => {
    if (!challenge || secondsLeft <= 0) return;
    setError(null);
    setLoading(true);
    try {
      const res = await verifyOtp({
        challengeId: challenge.challengeId,
        otp: codeToVerify.trim(),
      });
      setTransitioning(true);
      saveAuthSession(res.token, res.user, rememberMe);
      setTimeout(() => {
        if (res.user.role === "admin") {
          router.push("/admin");
        } else {
          router.push("/");
        }
      }, 280);
    } catch (err) {
      setTransitioning(false);
      setError(err instanceof Error ? err.message : "Verification code failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitOtpCode(otp);
  };

  const handleResendOtp = async () => {
    if (!challenge) return;
    setError(null);
    setOtp("");
    setSmsConsentOpen(false);
    setLoading(true);
    try {
      const res = await resendOtp(challenge.challengeId);
      setChallenge({
        ...challenge,
        challengeId: res.challengeId,
        referenceId: res.referenceId,
        maskedEmail: res.maskedEmail,
        maskedPhone: res.maskedPhone,
        deliveryChannel: res.deliveryChannel,
        expiresInSeconds: res.expiresInSeconds,
        devOtp: res.devOtp,
      });
      setInfo(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend code.");
    } finally {
      setLoading(false);
    }
  };

  const handleAllowSmsAutofill = () => {
    if (!challenge?.devOtp) return;
    const code = challenge.devOtp.slice(0, 6);
    setSmsConsentOpen(false);
    setSmsBannerVisible(false);
    setOtp(code);
    setTimeout(() => {
      void submitOtpCode(code);
    }, 320);
  };

  if (transitioning) {
    return <BrandLoader fullScreen label={t.login.loadingInfo} />;
  }

  const allPublicServices = [
    {
      title: t.login.publicManageIdentityTitle,
      desc: t.login.publicManageIdentityDesc,
      icon: <User className="h-8 w-8 stroke-[1.5] text-[#00653B] dark:text-[#B3E2CA]" />,
    },
    {
      title: t.dashboard.catalogueServices.authenticationServices,
      desc: "Manage service authorizations and secure identity verification.",
      icon: <ApkAssetIcon name="fingerprint.svg" size={34} className="h-8 w-8" />,
    },
    {
      title: t.login.publicTravelVisitorsTitle,
      desc: t.dashboard.services.travel_permit.desc,
      icon: <ApkAssetIcon name="travel.svg" size={34} className="h-8 w-8" />,
    },
    {
      title: t.login.publicViewDocumentsTitle,
      desc: t.login.publicViewDocumentsDesc,
      icon: <ApkAssetIcon name="qr_scan.svg" size={34} className="h-8 w-8" />,
    },
    {
      title: t.dashboard.catalogueServices.registerNewborn,
      desc: "Submit and track newborn registration certificates online.",
      icon: <ApkAssetIcon name="newborn.svg" size={34} className="h-8 w-8" />,
    },
    {
      title: t.dashboard.catalogueServices.renewDrivingLicense,
      desc: "Request driving license renewal and track processing updates.",
      icon: <ApkAssetIcon name="card.svg" size={34} className="h-8 w-8" />,
    },
    {
      title: t.dashboard.catalogueServices.renewResidentId,
      desc: "Renew Resident ID documents and inspect active permit dates.",
      icon: <ApkAssetIcon name="card.svg" size={34} className="h-8 w-8" />,
    },
    {
      title: t.dashboard.catalogueServices.reportMinorAccident,
      desc: t.dashboard.services.support_ticket.desc,
      icon: <ApkAssetIcon name="report_accident.svg" size={34} className="h-8 w-8" />,
    },
    {
      title: t.dashboard.catalogueServices.updatePassportInformation,
      desc: t.dashboard.services.id_renewal.desc,
      icon: <ApkAssetIcon name="passport.svg" size={34} className="h-8 w-8" />,
    },
  ];

  const publicServiceModal = selectedPublicService && (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3 pb-[calc(env(safe-area-inset-bottom)+1rem)] backdrop-blur-[1px] sm:items-center"
    >
      <div className="w-full max-w-md space-y-4 rounded-3xl border border-black/10 bg-white p-5 text-slate-900 shadow-2xl dark:border-white/10 dark:bg-[#28292C] dark:text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold">{selectedPublicService.title}</h3>
            <p className="font-ui-oblique mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {selectedPublicService.desc}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedPublicService(null)}
            aria-label="Close"
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="rounded-xl bg-[#00653B]/10 px-3.5 py-2.5 text-xs text-[#00653B] dark:bg-[#B3E2CA]/10 dark:text-[#B3E2CA]">
          {t.login.publicServiceLoginPrompt}
        </p>
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setSelectedPublicService(null)}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={enterCredentialsForm}
            className="rounded-xl bg-[#00653B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#005230] dark:bg-[#B3E2CA] dark:text-[#003820] dark:hover:bg-[#9FD8BC]"
          >
            {t.login.gatewayLoginBtn}
          </button>
        </div>
      </div>
    </div>
  );

  if (!challenge && view === "public-services") {
    const q = publicSearch.trim().toLocaleLowerCase();
    const visibleServices = allPublicServices.filter((item) =>
      item.title.toLocaleLowerCase().includes(q)
    );

    return (
      <main className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col bg-[#F4F6F8] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+0.9rem)] text-slate-900 dark:bg-[#191919] dark:text-white">
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setPublicSearch("");
              setView("gateway");
            }}
            aria-label={t.login.back}
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-black/5 dark:text-slate-200 dark:hover:bg-white/10"
          >
            <ArrowLeft className={`h-5 w-5 ${isRtl ? "rotate-180" : ""}`} />
          </button>
          <h1 className="text-[17px] font-extrabold tracking-tight">
            {t.login.gatewayPublicTitle}
          </h1>
          <div className="w-10" aria-hidden="true" />
        </header>

        <p className="font-ui-oblique mt-2 text-xs text-slate-500 dark:text-slate-300">
          {t.login.gatewayPublicSubtitle}
        </p>

        <label className="mt-4 flex h-12 items-center gap-3 rounded-full border border-slate-200/80 bg-white px-4 text-slate-500 shadow-[0_1px_4px_rgba(0,0,0,0.04)] dark:border-white/5 dark:bg-[#313235] dark:text-slate-300">
          <Search className="h-5 w-5 shrink-0 text-[#00653B] dark:text-[#B3E2CA]" />
          <input
            type="search"
            value={publicSearch}
            onChange={(e) => setPublicSearch(e.target.value)}
            aria-label={t.dashboard.searchByService}
            placeholder={t.dashboard.searchByService}
            className="font-ui-oblique min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-500 dark:placeholder:text-slate-400"
          />
        </label>

        <div className="mt-4 grid grid-cols-2 gap-3.5">
          {visibleServices.map((card) => (
            <button
              key={card.title}
              type="button"
              onClick={() =>
                setSelectedPublicService({ title: card.title, desc: card.desc })
              }
              className="flex min-h-[122px] flex-col justify-between rounded-[16px] bg-white p-4 text-start shadow-[0_2px_8px_rgba(0,0,0,0.06)] transition hover:ring-2 hover:ring-[#00653B]/30 dark:bg-[#313235]"
            >
              <div className="text-[#00653B] dark:text-[#B3E2CA]">{card.icon}</div>
              <span className="font-ui-oblique text-[13.5px] font-semibold leading-snug text-slate-900 dark:text-white">
                {card.title}
              </span>
            </button>
          ))}
          {visibleServices.length === 0 && (
            <p className="font-ui-oblique col-span-2 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {t.dashboard.noServicesMatch}
            </p>
          )}
        </div>

        <div className="mt-auto pt-6">
          <button
            type="button"
            onClick={enterCredentialsForm}
            className="font-ui-oblique flex h-[50px] w-full items-center justify-center gap-2.5 rounded-[14px] bg-[#00653B] text-[15px] font-bold text-white shadow-sm transition hover:bg-[#005230] dark:bg-[#B3E2CA] dark:text-[#003820]"
          >
            <span>{t.login.gatewayLoginBtn}</span>
          </button>
        </div>

        {publicServiceModal}
      </main>
    );
  }

  const enterNafathFlow = () => {
    setError(null);
    setInfo(null);
    setTransitioning(true);
    setTimeout(() => {
      setTransitioning(false);
      setView("nafath-error");
    }, 520);
  };

  if (!challenge && view === "nafath-error") {
    return (
      <main className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col bg-[#F4F6F8] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+0.9rem)] text-slate-900 dark:bg-[#191919] dark:text-white">
        <header className="flex items-center">
          <button
            type="button"
            onClick={() => setView("gateway")}
            aria-label={t.login.back}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#00653B] hover:bg-black/5 dark:text-[#B3E2CA] dark:hover:bg-white/10"
          >
            <ArrowLeft className={`h-5 w-5 ${isRtl ? "rotate-180" : ""}`} />
          </button>
        </header>

        <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#00653B]/10 text-[#00653B] dark:bg-[#B3E2CA]/15 dark:text-[#B3E2CA]">
            <AlertCircle className="h-9 w-9 stroke-[1.6]" />
          </div>
          <h1 className="mt-5 text-[22px] font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t.login.nafathCannotProceedTitle}
          </h1>
          <p className="font-ui-oblique mt-2 max-w-xs text-[13.5px] leading-relaxed text-slate-500 dark:text-slate-300">
            {t.login.nafathCannotProceedDesc}
          </p>
        </div>

        <div className="space-y-3 pt-6">
          <button
            type="button"
            onClick={enterCredentialsForm}
            className="font-ui-oblique flex h-[50px] w-full items-center justify-center rounded-[14px] bg-[#00653B] text-[15px] font-bold text-white shadow-sm transition hover:bg-[#005230] dark:bg-[#B3E2CA] dark:text-[#003820] dark:hover:bg-[#9FD8BC]"
          >
            {t.login.gatewayLoginBtn}
          </button>
          <button
            type="button"
            onClick={() => setView("gateway")}
            className="font-ui-oblique flex h-[50px] w-full items-center justify-center rounded-[14px] border border-[#00653B] bg-transparent text-[15px] font-semibold text-[#00653B] transition hover:bg-[#00653B]/10 dark:border-[#B3E2CA] dark:text-[#B3E2CA] dark:hover:bg-white/5"
          >
            {t.login.nafathTryAgain}
          </button>
        </div>
      </main>
    );
  }

  /* Video 00:02–00:03 Pre-Login Entry Gateway */
  if (!challenge && view === "gateway") {
    return (
      <main className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col bg-[#F4F6F8] text-slate-900 dark:bg-[#191919] dark:text-white">
        <section className="relative overflow-hidden rounded-b-[28px] bg-[#00653B] px-5 pb-6 pt-[calc(env(safe-area-inset-top)+0.9rem)] text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/absher/images/header_pattern.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 h-56 w-56 select-none object-cover object-left-top opacity-[0.14] brightness-0 invert"
          />

          <div className="relative z-10 flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setGatewaySettingsOpen(true)}
              aria-label="Settings"
              className="rounded-xl p-2 text-white transition hover:bg-white/15"
            >
              <Settings className="h-[23px] w-[23px] stroke-[1.55]" />
            </button>
            <button
              type="button"
              onClick={() => setInfo(t.login.adminControlledNote)}
              aria-label={t.nav.notifications}
              className="rounded-xl p-2 text-white transition hover:bg-white/15"
            >
              <Bell className="h-[23px] w-[23px] stroke-[1.55]" />
            </button>
          </div>

          <div className="relative z-10 mt-3 flex flex-col items-center">
            <BrandHeaderLogos
              variant="login"
              brandName={t.brandName}
              lightOnDarkBackground
            />
            <h1 className="mt-3.5 text-center text-[21px] font-extrabold tracking-tight text-white">
              {t.brandName} {t.login.gatewayTitle}
            </h1>
          </div>

          <div className="relative z-10 mt-6 space-y-3">
            <button
              type="button"
              onClick={enterNafathFlow}
              className="font-ui-oblique flex h-[50px] w-full items-center justify-center gap-3 rounded-[14px] bg-[#313335] text-[14.5px] font-semibold text-white transition hover:bg-[#3A3D3F]"
            >
              <NafathWordmarkIcon className="h-[22px] w-auto shrink-0" />
              <span>{t.login.gatewaySsoBtn}</span>
            </button>

            <button
              type="button"
              onClick={enterCredentialsForm}
              className="font-ui-oblique flex h-[50px] w-full items-center justify-center gap-2.5 rounded-[14px] bg-[#B3E2CA] text-[15px] font-bold text-[#151817] shadow-sm transition hover:bg-[#A3D9BE]"
            >
              <BrandMarkIcon
                className="h-[22px] w-auto"
                brandName={t.brandName}
                preserveOriginalColor
              />
              <span>{t.login.gatewayLoginBtn}</span>
            </button>
          </div>

          {info && (
            <div className="relative z-10 mt-3 rounded-xl bg-black/25 px-3.5 py-2.5 text-center text-xs text-emerald-100">
              {info}
            </div>
          )}
        </section>

        <section className="flex flex-1 flex-col justify-between px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-6">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-extrabold text-slate-900 dark:text-white">
                {t.login.gatewayPublicTitle}
              </h2>
              <button
                type="button"
                onClick={() => setView("public-services")}
                className="font-ui-oblique text-[13.5px] font-semibold text-[#00653B] dark:text-[#B3E2CA]"
              >
                {t.dashboard.seeAll}
              </button>
            </div>

            <div className="-mx-5 mt-3.5 grid auto-cols-[43%] grid-flow-col grid-rows-2 gap-3.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {allPublicServices.map((card) => (
                <button
                  key={card.title}
                  type="button"
                  onClick={() =>
                    setSelectedPublicService({ title: card.title, desc: card.desc })
                  }
                  className="flex min-h-[124px] flex-col justify-between rounded-[16px] bg-white p-4 text-start shadow-[0_2px_8px_rgba(0,0,0,0.06)] transition hover:ring-2 hover:ring-[#00653B]/30 dark:bg-[#313235]"
                >
                  <div className="text-[#00653B] dark:text-[#B3E2CA]">{card.icon}</div>
                  <span className="font-ui-oblique text-[13.5px] font-semibold leading-snug text-slate-900 dark:text-white">
                    {card.title}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 pt-6">
            <p className="font-ui-oblique text-[11.5px] font-semibold text-slate-500 dark:text-slate-300">
              {t.login.gatewayPoweredBy}
            </p>
            <NicStarburstIcon className="h-[18px] w-[18px] shrink-0" />
          </div>
        </section>

        {publicServiceModal}

        {gatewaySettingsOpen && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3 pb-[calc(env(safe-area-inset-bottom)+1rem)] backdrop-blur-[1px] sm:items-center"
          >
            <div className="w-full max-w-md space-y-4 rounded-3xl border border-black/10 bg-white p-5 text-slate-900 shadow-2xl dark:border-white/10 dark:bg-[#28292C] dark:text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00653B]/10 text-[#00653B] dark:bg-[#B3E2CA]/15 dark:text-[#B3E2CA]">
                    <Languages className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold">{lang === "ar" ? "الإعدادات" : "Settings"}</h3>
                    <p className="font-ui-oblique text-[11px] text-slate-500 dark:text-slate-300">
                      {t.other.languageLabel}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setGatewaySettingsOpen(false)}
                  aria-label="Close"
                  className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <p className="font-ui-oblique mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {t.other.languageLabel}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setLang("en")}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                        lang === "en"
                          ? "border-[#00653B] bg-[#00653B]/10 text-[#00653B] dark:border-[#B3E2CA] dark:bg-[#B3E2CA]/15 dark:text-[#B3E2CA]"
                          : "border-slate-200 text-slate-700 dark:border-white/10 dark:text-slate-200"
                      }`}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => setLang("ar")}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                        lang === "ar"
                          ? "border-[#00653B] bg-[#00653B]/10 text-[#00653B] dark:border-[#B3E2CA] dark:bg-[#B3E2CA]/15 dark:text-[#B3E2CA]"
                          : "border-slate-200 text-slate-700 dark:border-white/10 dark:text-slate-200"
                      }`}
                    >
                      العربية
                    </button>
                  </div>
                </div>

                <div>
                  <p className="font-ui-oblique mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {t.other.appearanceLabel}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setThemeMode(true)}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                        darkMode
                          ? "border-[#00653B] bg-[#00653B]/10 text-[#00653B] dark:border-[#B3E2CA] dark:bg-[#B3E2CA]/15 dark:text-[#B3E2CA]"
                          : "border-slate-200 text-slate-700 dark:border-white/10 dark:text-slate-200"
                      }`}
                    >
                      {lang === "ar" ? "الوضع الداكن" : "Dark Mode"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setThemeMode(false)}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                        !darkMode
                          ? "border-[#00653B] bg-[#00653B]/10 text-[#00653B] dark:border-[#B3E2CA] dark:bg-[#B3E2CA]/15 dark:text-[#B3E2CA]"
                          : "border-slate-200 text-slate-700 dark:border-white/10 dark:text-slate-200"
                      }`}
                    >
                      {lang === "ar" ? "الوضع الفاتح" : "Light Mode"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col bg-[#F4F6F8] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+0.9rem)] text-slate-900 dark:bg-[#191919] dark:text-white">
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            if (challenge) {
              setChallenge(null);
              setError(null);
              setInfo(null);
            } else {
              setView("gateway");
              setError(null);
              setInfo(null);
            }
          }}
          aria-label={t.login.back}
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#00653B] hover:bg-black/5 dark:text-[#B3E2CA] dark:hover:bg-white/10"
        >
          <ArrowLeft className={`h-5 w-5 ${isRtl ? "rotate-180" : ""}`} />
        </button>
      </header>

      <div className="mt-4 flex flex-col items-center">
        <div className="text-[#00653B] dark:text-white">
          <BrandHeaderLogos variant="login" brandName={t.brandName} />
        </div>
        <h1 className="mt-5 text-center text-[24px] font-extrabold tracking-tight">
          {challenge ? t.login.otpTitle : t.login.title}
        </h1>
      </div>

      {!challenge ? (
        <form onSubmit={handleCredentialsSubmit} className="mt-7 flex flex-1 flex-col">
          <div className="space-y-3.5">
            <div className="rounded-[12px] border border-[#DCE5E0] bg-white px-4 py-2.5 transition focus-within:border-[#00653B] dark:border-[#4F5255] dark:bg-[#2B2D2F] dark:focus-within:border-[#B3E2CA]">
              <label
                htmlFor="login-identifier"
                className="font-ui-oblique block text-[11.5px] font-medium text-slate-500 dark:text-slate-300"
              >
                {t.login.identifierLabel}
              </label>
              <input
                id="login-identifier"
                type="text"
                dir="ltr"
                autoComplete="username"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={t.login.identifierPlaceholder}
                className="font-ui-oblique mt-1 w-full bg-transparent text-[14.5px] outline-none placeholder:text-slate-400 focus:ring-0 dark:placeholder:text-slate-400"
              />
            </div>

            <div className="rounded-[12px] border border-[#DCE5E0] bg-white px-4 py-2.5 transition focus-within:border-[#00653B] dark:border-[#4F5255] dark:bg-[#2B2D2F] dark:focus-within:border-[#B3E2CA]">
              <label
                htmlFor="login-password"
                className="font-ui-oblique block text-[11.5px] font-medium text-slate-500 dark:text-slate-300"
              >
                {t.login.password}
              </label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  dir="ltr"
                  autoComplete="current-password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.login.passwordPlaceholder}
                  className="font-ui-oblique w-full bg-transparent text-[14.5px] outline-none placeholder:text-slate-400 focus:ring-0 dark:placeholder:text-slate-300"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={t.login.togglePassword}
                  className="shrink-0 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <label className="font-ui-oblique flex cursor-pointer items-center gap-2.5 pt-1 text-[13.5px] text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="peer sr-only"
              />
              <span className="flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-[4px] border border-slate-400 bg-transparent peer-focus-visible:ring-2 peer-focus-visible:ring-[#006B44]/30 dark:border-slate-500">
                {rememberMe && <Check className="h-3.5 w-3.5 text-[#006B44] dark:text-[#7DD3AC]" />}
              </span>
              <span>{t.login.keepLoggedIn}</span>
            </label>

            <p className="font-ui-oblique flex items-start gap-2.5 text-[12px] leading-relaxed text-slate-500 dark:text-slate-200">
              <SolidInfoBadge className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t.login.biometricHint}</span>
            </p>

            {/* Crossed-line 4-digit visual verification box — shown only after repeated failed logins */}
            {showCaptcha && (
              <div className="rounded-[16px] bg-[#E5EAE8] p-3.5 dark:bg-[#5A5D60]">
                <div className="flex items-center gap-3">
                  <svg
                    viewBox="0 0 220 56"
                    aria-label="Visual verification number"
                    className="h-16 flex-1 select-none rounded-[4px] bg-white"
                  >
                    <rect width="220" height="56" fill="#FFFFFF" />
                    <circle cx="24" cy="14" r="1.4" fill="#CBD5E1" />
                    <circle cx="58" cy="42" r="1.2" fill="#94A3B8" />
                    <circle cx="96" cy="11" r="1.5" fill="#CBD5E1" />
                    <circle cx="144" cy="44" r="1.3" fill="#94A3B8" />
                    <circle cx="182" cy="18" r="1.4" fill="#CBD5E1" />
                    <circle cx="204" cy="39" r="1.2" fill="#94A3B8" />
                    <g fill="#1E3AF2" fontFamily="monospace" fontSize="34" fontWeight="800">
                      <text x="34" y="40" transform="rotate(-10 42 32)">{captchaCode[0]}</text>
                      <text x="78" y="38" transform="rotate(8 88 30)">{captchaCode[1]}</text>
                      <text x="122" y="41" transform="rotate(-7 132 32)">{captchaCode[2]}</text>
                      <text x="164" y="38" transform="rotate(11 174 30)">{captchaCode[3]}</text>
                    </g>
                    <path
                      d="M12 31 C 52 14, 92 44, 134 24 S 184 39, 208 22"
                      fill="none"
                      stroke="#111827"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M16 20 C 66 42, 118 14, 202 36"
                      fill="none"
                      stroke="#64748B"
                      strokeWidth="1.4"
                      strokeDasharray="6 4"
                    />
                  </svg>
                  <button
                    type="button"
                    onClick={() => {
                      setCaptchaCode(generateVisualCode());
                      setCaptchaInput("");
                    }}
                    aria-label="Refresh verification code"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#00995D] transition hover:bg-black/5 dark:text-[#00A86B] dark:hover:bg-white/10"
                  >
                    <RefreshCw className="h-5 w-5 stroke-[2.2]" />
                  </button>
                </div>
                <div className="mt-3 rounded-[12px] bg-white px-4 py-2.5 dark:bg-[#2E3032]">
                  <label
                    htmlFor="login-captcha"
                    className="font-ui-oblique block text-[11.5px] font-medium text-slate-500 dark:text-slate-300"
                  >
                    {t.login.captchaLabel}
                  </label>
                  <input
                    id="login-captcha"
                    type="text"
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={captchaInput}
                    onChange={(e) => setCaptchaInput(e.target.value.replace(/\D/g, ""))}
                    placeholder={t.login.captchaPlaceholder}
                    className="font-ui-oblique mt-1 w-full bg-transparent text-[14.5px] tracking-widest outline-none placeholder:tracking-normal placeholder:text-slate-400 focus:ring-0 dark:placeholder:text-slate-300"
                  />
                </div>
              </div>
            )}
          </div>

          {info && !error && (
            <div className="mt-4 rounded-xl bg-[#DFF0E7] p-3 text-xs text-[#006B44] dark:bg-[#171A19] dark:text-[#7DD3AC]">
              {info}
            </div>
          )}
          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-auto pt-6">
            <button
              type="submit"
              disabled={loading}
              className={`font-ui-oblique flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] text-[15px] font-bold shadow-sm transition disabled:opacity-60 ${
                identifier.trim() && password.length >= 6 && (!showCaptcha || captchaInput.length === 4)
                  ? "bg-[#00653B] text-white hover:bg-[#005230] dark:bg-[#B3E2CA] dark:text-[#003820] dark:hover:bg-[#9FD8BC]"
                  : "bg-[#9AB3A4] text-[#1A241E] dark:bg-[#6E8677] dark:text-[#1A241E]"
              }`}
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t.login.continueOtp}
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setInfo(t.login.forgotPasswordNote);
              }}
              className="font-ui-oblique mt-4 w-full py-2 text-center text-[14px] font-semibold text-[#00653B] dark:text-[#B3E2CA]"
            >
              {t.login.forgotPassword}
            </button>
          </div>
        </form>
      ) : (
        <section className="mt-3 flex flex-1 flex-col">
          <p className="font-ui-oblique text-center text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-200">
            {t.login.otpSentTo}{" "}
            <span dir="ltr" className="font-semibold text-slate-900 dark:text-white">
              {challenge.deliveryChannel === "email"
                ? challenge.maskedEmail || challenge.email
                : challenge.maskedPhone || "+966 5* *** *482"}
            </span>{" "}
            {t.login.otpViaSms}
          </p>

          {challenge.deliveryChannel === "email" && (
            <p className="mt-4 rounded-xl bg-[#DFF0E7] p-3 text-center text-xs font-medium text-[#006B44] dark:bg-[#171A19] dark:text-[#7DD3AC]">
              {t.login.emailDeliveredNote}
            </p>
          )}
          {challenge.adminControlled && (
            <p className="mt-4 rounded-xl bg-[#DFF0E7] p-3 text-center text-xs font-medium text-[#006B44] dark:bg-[#171A19] dark:text-[#B3E2CA]">
              Enter the 6-digit verification code provided by your administrator.
            </p>
          )}
          {secondsLeft === 0 && (
            <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-center text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              {t.login.otpExpiredMsg}
            </p>
          )}

          <form onSubmit={handleOtpSubmit} className="mt-7 flex flex-1 flex-col">
            <div dir="ltr" className="grid grid-cols-6 gap-2.5">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <input
                  key={idx}
                  id={`login-otp-${idx}`}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  disabled={secondsLeft === 0}
                  value={otp[idx] || ""}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "");
                    if (digits.length > 1) {
                      const nextOtp = digits.slice(0, 6);
                      setOtp(nextOtp);
                      const targetIdx = Math.min(5, nextOtp.length);
                      document.getElementById(`login-otp-${targetIdx}`)?.focus();
                      return;
                    }
                    const chars = otp.padEnd(6, " ").split("");
                    chars[idx] = digits || " ";
                    const joined = chars.join("").replace(/\s+/g, "").slice(0, 6);
                    setOtp(joined);
                    if (digits && idx < 5) {
                      document.getElementById(`login-otp-${idx + 1}`)?.focus();
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Backspace" && !otp[idx] && idx > 0) {
                      document.getElementById(`login-otp-${idx - 1}`)?.focus();
                    }
                  }}
                  className="h-14 w-full rounded-[14px] border border-[#DCE5E0] bg-white text-center font-mono text-xl font-bold outline-none transition focus:border-[#00653B] focus:ring-1 focus:ring-[#00653B] disabled:opacity-50 dark:border-[#484C50] dark:bg-transparent dark:focus:border-[#7DD3AC] dark:focus:ring-[#7DD3AC]"
                />
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono">{formatCountdown(secondsLeft)}</span>
              <button
                type="button"
                disabled={loading}
                onClick={handleResendOtp}
                className="font-ui-oblique inline-flex items-center gap-1 font-semibold text-[#00653B] hover:underline disabled:opacity-50 dark:text-[#B3E2CA]"
              >
                <RefreshCw className="h-3 w-3" /> {t.login.resendOtp}
              </button>
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="mt-auto pt-8">
              <button
                type="submit"
                disabled={loading || otp.length !== 6 || secondsLeft === 0}
                className="font-ui-oblique flex h-[50px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#00653B] text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#005230] disabled:opacity-60 dark:bg-[#B3E2CA] dark:text-[#003820]"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {t.login.verifyOpen}
              </button>
            </div>
          </form>
        </section>
      )}

      {smsBannerVisible && challenge?.devOtp && (
        <div className="fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.6rem)] z-50 mx-auto w-[calc(100%-1.5rem)] max-w-md rounded-2xl border border-[#00653B]/30 bg-white/95 p-3.5 text-slate-900 shadow-2xl backdrop-blur-md dark:border-[#B3E2CA]/25 dark:bg-[#242628]/95 dark:text-white">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#00653B] text-white dark:bg-[#B3E2CA] dark:text-[#003820]">
              <MessageSquareText className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-300">
                <span dir="ltr">
                  Messages • {challenge.maskedPhone || "+966 5* *** *482"}
                </span>
                <span>now</span>
              </div>
              <p className="mt-0.5 text-xs leading-snug">
                Verification code:{" "}
                <span dir="ltr" className="font-mono font-bold tracking-wider text-[#00653B] dark:text-[#B3E2CA]">
                  {challenge.devOtp}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSmsBannerVisible(false)}
              aria-label="Dismiss notification"
              className="rounded-full p-1 text-slate-400 hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {smsConsentOpen && challenge?.devOtp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sms-consent-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 pb-[calc(env(safe-area-inset-bottom)+1rem)] backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-3xl border border-black/10 bg-white p-5 text-slate-900 shadow-2xl dark:border-white/10 dark:bg-[#28292C] dark:text-white">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#00653B]/10 text-[#00653B] dark:bg-[#B3E2CA]/15 dark:text-[#B3E2CA]">
                <MessageSquareText className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 id="sms-consent-title" className="text-[15px] font-bold leading-snug">
                  {t.login.smsPromptTitle}
                </h3>
                <p className="font-ui-oblique mt-1.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {t.login.smsPromptBody}{" "}
                  <span dir="ltr" className="font-semibold text-slate-900 dark:text-white">
                    {challenge.maskedPhone || "+966 5* *** *482"}
                  </span>
                  .
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSmsConsentOpen(false)}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
              >
                {t.login.smsDeny}
              </button>
              <button
                type="button"
                onClick={handleAllowSmsAutofill}
                className="rounded-xl bg-[#00653B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#005230] dark:bg-[#B3E2CA] dark:text-[#003820] dark:hover:bg-[#9FD8BC]"
              >
                {t.login.smsAllow}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
