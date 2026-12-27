"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BellRing,
  Check,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Languages,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { BrandHeaderLogos } from "@/components/BrandMark";
import {
  loginUser,
  resendOtp,
  verifyOtp,
  type OtpChallengeResponse,
} from "@/lib/api";
import { saveAuthSession } from "@/lib/storage";
import { useLang } from "@/components/LanguageContext";

function generateVisualCode(): string {
  return String(1000 + Math.floor(Math.random() * 9000));
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function LoginPage() {
  const router = useRouter();
  const { lang, toggleLang, t, isRtl } = useLang();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [captchaCode, setCaptchaCode] = useState("1506");
  const [captchaInput, setCaptchaInput] = useState("");
  const [otp, setOtp] = useState("");
  const [challenge, setChallenge] = useState<OtpChallengeResponse | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [copiedCode, setCopiedCode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    setCaptchaCode(generateVisualCode());
  }, []);

  useEffect(() => {
    if (!challenge) return;
    setSecondsLeft(challenge.expiresInSeconds || 300);
  }, [challenge]);

  useEffect(() => {
    if (!challenge || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [challenge, secondsLeft]);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (captchaInput.trim() !== captchaCode) {
      setError("Security verification code does not match. Please try again.");
      setCaptchaCode(generateVisualCode());
      setCaptchaInput("");
      return;
    }
    setLoading(true);
    try {
      const res = await loginUser({ identifier, password });
      if (!res.requiresOtp) {
        saveAuthSession(res.token, res.user, rememberMe);
        router.push(res.user.role === "admin" ? "/admin" : "/");
        return;
      }
      setChallenge(res);
      setOtp("");
      setInfo(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge || secondsLeft <= 0) return;
    setError(null);
    setLoading(true);
    try {
      const res = await verifyOtp({ challengeId: challenge.challengeId, otp: otp.trim() });
      saveAuthSession(res.token, res.user, rememberMe);
      if (res.user.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification code failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!challenge) return;
    setError(null);
    setOtp("");
    setLoading(true);
    try {
      const res = await resendOtp(challenge.challengeId);
      setChallenge({
        ...challenge,
        challengeId: res.challengeId,
        referenceId: res.referenceId,
        maskedEmail: res.maskedEmail,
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

  const handleCopyDevOtp = async () => {
    if (!challenge?.devOtp) return;
    await navigator.clipboard.writeText(challenge.devOtp);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col bg-[#F4F6F8] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+1rem)] text-slate-900 dark:bg-[#191919] dark:text-white">
      <header className="flex items-center justify-between">
        <Link
          href="/"
          aria-label={t.login.back}
          className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/5"
        >
          <ArrowLeft className={`h-5 w-5 ${isRtl ? "rotate-180" : ""}`} />
        </Link>
        <button
          type="button"
          onClick={toggleLang}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-semibold text-[#006B44] dark:text-[#7DD3AC]"
        >
          <Languages className="h-4 w-4" />
          {lang === "en" ? "العربية" : "English"}
        </button>
      </header>

      <div className="mt-8 flex flex-col items-center">
        <div className="text-[#00653B] dark:text-white">
          <BrandHeaderLogos variant="login" brandName={t.brandName} />
        </div>
        <h1 className="mt-6 text-center text-[23px] font-bold tracking-tight">
          {t.login.title}
        </h1>
      </div>

      {challenge?.devOtp && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-[#006B44] p-3.5 text-white shadow-sm">
          <div className="flex items-start gap-2.5">
            <BellRing className="mt-1 h-4 w-4 shrink-0 text-[#7DD3AC]" />
            <div>
              <div className="text-[11px] font-medium text-emerald-100">
                {t.login.devOtpLabel}{" "}
                <span dir="ltr" className="font-mono font-bold text-white">
                  {challenge.referenceId || "VRF"}
                </span>
              </div>
              <div dir="ltr" className="mt-0.5 font-mono text-lg font-bold tracking-[0.25em]">
                {challenge.devOtp}
              </div>
              <p className="text-[10px] text-emerald-100/90">{t.login.devOtpNote}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (!challenge.devOtp) return;
                setOtp(challenge.devOtp.slice(0, 6));
              }}
              className="rounded-xl bg-[#B3E2CA] px-2.5 py-2 text-xs font-bold text-[#003820] hover:bg-[#9FD8BC]"
            >
              Auto-fill
            </button>
            <button
              type="button"
              onClick={() => void handleCopyDevOtp()}
              aria-label={t.login.copyCode}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25"
            >
              {copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
        </div>
      )}

      {!challenge ? (
        <form onSubmit={handleCredentialsSubmit} className="mt-10 flex flex-1 flex-col">
          <div className="space-y-4">
            <div className="rounded-[20px] border border-[#DCE5E0] bg-white px-5 py-3.5 shadow-[0_2px_5px_rgba(0,0,0,0.025)] dark:border-[#484C50] dark:bg-[#313235]">
              <label
                htmlFor="login-identifier"
                className="block text-[13px] font-medium text-slate-500 dark:text-slate-400"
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
                className="mt-1.5 w-full bg-transparent text-[15px] outline-none placeholder:text-slate-400 focus:ring-0"
              />
            </div>

            <div className="rounded-[20px] border border-[#DCE5E0] bg-white px-5 py-3.5 shadow-[0_2px_5px_rgba(0,0,0,0.025)] dark:border-[#484C50] dark:bg-[#313235]">
              <label
                htmlFor="login-password"
                className="block text-[13px] font-medium text-slate-500 dark:text-slate-400"
              >
                {t.login.password}
              </label>
              <div className="mt-1.5 flex items-center gap-2">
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
                  className="w-full bg-transparent text-[15px] outline-none placeholder:text-slate-400 focus:ring-0"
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

            <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="peer sr-only"
              />
              <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border-2 border-[#006B44] bg-white peer-focus-visible:ring-2 peer-focus-visible:ring-[#006B44]/30 dark:bg-[#242827]">
                {rememberMe && <Check className="h-3.5 w-3.5 text-[#006B44] dark:text-[#7DD3AC]" />}
              </span>
              <span>{t.login.keepLoggedIn}</span>
            </label>

            <p className="flex items-start gap-2 text-[12px] leading-relaxed text-slate-500 dark:text-slate-400">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2581C4]" />
              <span>{t.login.biometricHint}</span>
            </p>

            {/* Video 00:06–00:14 crossed-line 4-digit visual verification box + refresh */}
            <div className="overflow-hidden rounded-[20px] border border-[#DCE5E0] bg-white shadow-[0_2px_5px_rgba(0,0,0,0.025)] dark:border-[#484C50] dark:bg-[#313235]">
              <div className="flex items-center justify-between gap-3 bg-[#F6F8F9] px-4 py-2.5 dark:bg-[#E7ECEF]">
                <svg
                  viewBox="0 0 220 56"
                  aria-label="Visual verification number"
                  className="h-14 flex-1 select-none"
                >
                  <rect width="220" height="56" rx="8" fill="#F6F8F9" />
                  <circle cx="24" cy="14" r="1.4" fill="#CBD5E1" />
                  <circle cx="58" cy="42" r="1.2" fill="#94A3B8" />
                  <circle cx="96" cy="11" r="1.5" fill="#CBD5E1" />
                  <circle cx="144" cy="44" r="1.3" fill="#94A3B8" />
                  <circle cx="182" cy="18" r="1.4" fill="#CBD5E1" />
                  <circle cx="204" cy="39" r="1.2" fill="#94A3B8" />
                  <g fill="#163E96" fontFamily="monospace" fontSize="33" fontWeight="800">
                    <text x="34" y="40" transform="rotate(-10 42 32)">{captchaCode[0]}</text>
                    <text x="78" y="38" transform="rotate(8 88 30)">{captchaCode[1]}</text>
                    <text x="122" y="41" transform="rotate(-7 132 32)">{captchaCode[2]}</text>
                    <text x="164" y="38" transform="rotate(11 174 30)">{captchaCode[3]}</text>
                  </g>
                  <path
                    d="M12 31 C 52 14, 92 44, 134 24 S 184 39, 208 22"
                    fill="none"
                    stroke="#1D4ED8"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M16 20 C 66 42, 118 14, 202 36"
                    fill="none"
                    stroke="#64748B"
                    strokeWidth="1.5"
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
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#006B44] shadow-xs transition hover:bg-emerald-50"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
              <div className="border-t border-[#DCE5E0] px-5 py-3.5 dark:border-white/10">
                <label
                  htmlFor="login-captcha"
                  className="block text-[13px] font-medium text-slate-500 dark:text-slate-400"
                >
                  Verification Code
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
                  placeholder="Enter 4-digit code"
                  className="mt-1.5 w-full bg-transparent text-[15px] tracking-widest outline-none placeholder:tracking-normal placeholder:text-slate-400 focus:ring-0"
                />
              </div>
            </div>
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

          <div className="mt-auto pt-8">
            <button
              type="submit"
              disabled={loading}
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#00653B] text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#005230] disabled:opacity-60 dark:bg-[#5D7868] dark:hover:bg-[#6C8B78]"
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
              className="mt-4 w-full py-2 text-center text-sm font-semibold text-[#00653B] dark:text-[#B3E2CA]"
            >
              {t.login.forgotPassword}
            </button>
          </div>
        </form>
      ) : (
        <section className="mt-9 flex flex-1 flex-col">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setChallenge(null);
                setError(null);
                setInfo(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              <ArrowLeft className={`h-3.5 w-3.5 ${isRtl ? "rotate-180" : ""}`} /> {t.login.back}
            </button>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
                secondsLeft > 30
                  ? "bg-[#006B44]/10 text-[#006B44] dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]"
                  : "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
              }`}
            >
              <Clock className="h-3 w-3" />
              {formatCountdown(secondsLeft)}
            </span>
          </div>
          <div className="mt-6 flex items-center gap-3">
            <KeyRound className="h-5 w-5 text-[#006B44] dark:text-[#7DD3AC]" />
            <div>
              <h2 className="text-base font-bold">{t.login.otpTitle}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.login.otpSentTo}{" "}
                <span dir="ltr" className="font-semibold text-slate-700 dark:text-slate-200">
                  {challenge.maskedEmail || challenge.email}
                </span>
                {challenge.referenceId ? (
                  <>
                    {" "}• {t.login.otpRefLabel}:{" "}
                    <span dir="ltr" className="font-mono font-semibold">{challenge.referenceId}</span>
                  </>
                ) : null}
              </p>
            </div>
          </div>
          {challenge.deliveryChannel === "email" && (
            <p className="mt-5 rounded-xl bg-[#DFF0E7] p-3 text-xs font-medium text-[#006B44] dark:bg-[#171A19] dark:text-[#7DD3AC]">
              {t.login.emailDeliveredNote}
            </p>
          )}
          {secondsLeft === 0 && (
            <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              {t.login.otpExpiredMsg}
            </p>
          )}
          <form onSubmit={handleOtpSubmit} className="mt-6">
            <label
              htmlFor="login-otp-0"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              {t.login.otpCodeLabel}
            </label>
            <div dir="ltr" className="mt-3 grid grid-cols-6 gap-2.5">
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
                  className="h-13 w-full rounded-2xl border border-[#DCE5E0] bg-white text-center font-mono text-xl font-bold outline-none transition focus:border-[#00653B] focus:ring-2 focus:ring-[#00653B]/20 disabled:opacity-50 dark:border-[#484C50] dark:bg-[#313235]"
                />
              ))}
            </div>
            <button
              type="submit"
              disabled={loading || otp.length !== 6 || secondsLeft === 0}
              className="mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#00653B] text-sm font-semibold text-white shadow-sm transition hover:bg-[#005230] disabled:opacity-60 dark:bg-[#B3E2CA] dark:text-[#003820]"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t.login.verifyOpen}
            </button>
          </form>
          <button
            type="button"
            disabled={loading}
            onClick={handleResendOtp}
            className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold disabled:opacity-50 ${
              secondsLeft === 0
                ? "border-[#006B44] bg-[#006B44]/10 text-[#006B44] dark:border-[#7DD3AC] dark:text-[#7DD3AC]"
                : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
            }`}
          >
            <RefreshCw className="h-3.5 w-3.5" /> {t.login.resendOtp}
          </button>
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
        </section>
      )}
    </main>
  );
}
