"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCircle2, Clock, Info, LogIn, MoreHorizontal, ShieldCheck, X } from "lucide-react";
import {
  fetchDirectoryRecords,
  fetchMyServices,
  type DirectoryRecordItem,
  type ServiceRequestItem,
} from "@/lib/api";
import { getAuthToken } from "@/lib/storage";
import { useLang } from "@/components/LanguageContext";
import { ApkAssetIcon } from "@/components/ApkAssetIcon";
import { BrandLoader } from "@/components/BrandLoader";

interface ActivityNotice {
  id: string;
  kind: "service" | "directory";
  title: string;
  code: string;
  status: string;
  date: string;
  href: string;
}

export default function NotificationsPage() {
  const { t } = useLang();
  const [hasToken, setHasToken] = useState(false);
  const [notices, setNotices] = useState<ActivityNotice[]>([]);
  const [activeTab, setActiveTab] = useState<"notifications" | "announcements">("notifications");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFeed = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setHasToken(false);
      setLoading(false);
      return;
    }

    setHasToken(true);
    setLoading(true);
    setError(null);
    try {
      const [srvRes, famRes, wrkRes] = await Promise.all([
        fetchMyServices(token),
        fetchDirectoryRecords(token, "family"),
        fetchDirectoryRecords(token, "worker"),
      ]);

      const serviceNotices: ActivityNotice[] = srvRes.items.map((item: ServiceRequestItem) => ({
        id: `srv-${item.id}`,
        kind: "service",
        title: item.title,
        code: item.referenceCode,
        status: t.dashboard.statuses[item.status],
        date: item.updatedAt || item.createdAt,
        href: "/dashboard",
      }));

      const dirNotices: ActivityNotice[] = [...famRes.items, ...wrkRes.items].map(
        (rec: DirectoryRecordItem) => ({
          id: `dir-${rec.id}`,
          kind: "directory",
          title: `${rec.fullName} — ${rec.relationOrRole}`,
          code: rec.permitCode,
          status: t.directory.statuses[rec.status],
          date: rec.updatedAt || rec.createdAt,
          href: rec.category === "family" ? "/family" : "/workers",
        })
      );

      const merged = [...serviceNotices, ...dirNotices].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      setNotices(merged);
    } catch (err) {
      setNotices([]);
      setError(err instanceof Error ? err.message : "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  if (loading) {
    return <BrandLoader label={t.login.loadingInfo} />;
  }

  if (!hasToken) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-white/10 dark:bg-[#242827]">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]">
          <ApkAssetIcon name="bell.svg" size={24} className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-bold">{t.notifications.title}</h1>
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {t.notifications.signInDesc}
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#0B6E4F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#09593F]"
        >
          <LogIn className="h-4 w-4" /> {t.dashboard.goToSignIn}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-4">
      {/* Dedicated Video Header: X Inbox ... (02:18–02:24) */}
      <div className="sticky top-0 z-20 -mx-4 -mt-5 flex items-center justify-between bg-[#F4F6F8] px-4 py-3.5 text-slate-900 dark:bg-[#191919] dark:text-white">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            aria-label={t.login.back}
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </Link>
          <h1 className="font-ui-oblique text-[18px] font-bold">Inbox</h1>
        </div>
        <button
          type="button"
          onClick={() => void loadFeed()}
          aria-label="Refresh inbox"
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
        >
          <MoreHorizontal className="h-5 w-5" />
        </button>
      </div>

      {/* Inbox two-tab bar matching video 02:18–02:23 */}
      <div className="grid grid-cols-2 border-b border-slate-200 dark:border-white/10">
        <button
          type="button"
          onClick={() => setActiveTab("notifications")}
          className={`font-ui-oblique border-b-2 py-3 text-sm font-semibold transition ${
            activeTab === "notifications"
              ? "border-[#00653B] text-[#00653B] dark:border-[#B3E2CA] dark:text-[#B3E2CA]"
              : "border-transparent text-slate-500 dark:text-slate-400"
          }`}
        >
          Notifications
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("announcements")}
          className={`font-ui-oblique border-b-2 py-3 text-sm font-semibold transition ${
            activeTab === "announcements"
              ? "border-[#00653B] text-[#00653B] dark:border-[#B3E2CA] dark:text-[#B3E2CA]"
              : "border-transparent text-slate-500 dark:text-slate-400"
          }`}
        >
          Announcements
        </button>
      </div>

      {activeTab === "announcements" ? (
        <div className="flex min-h-[42vh] flex-col items-center justify-center px-4 text-center">
          <div className="mb-3 text-slate-400 dark:text-white/85">
            <Bell className="h-11 w-11" />
          </div>
          <p className="text-[16px] font-extrabold text-slate-900 dark:text-white">No Announcements</p>
          <p className="font-ui-oblique mt-1.5 max-w-xs text-xs text-slate-500 dark:text-slate-300">
            You&apos;re all caught up. Once you have new announcements, they will display here.
          </p>
        </div>
      ) : (
        <>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      {!error && notices.length === 0 ? (
        <div className="space-y-4">
          <div className="rounded-[16px] bg-white p-4 shadow-sm dark:bg-[#313235]">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-50 text-[#5BA4E5] dark:bg-[#233240] dark:text-[#82C4FA]">
                <Info className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-ui-oblique text-[14.5px] font-bold text-slate-900 dark:text-white">
                  Get Important Updates
                </div>
                <p className="font-ui-oblique mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-300">
                  We&apos;ll notify you about due dates, appointments and items you need to action.
                </p>
                <div className="mt-2.5 flex justify-end">
                  <Link
                    href="/other#settings"
                    className="font-ui-oblique text-xs font-semibold text-[#00653B] dark:text-[#B3E2CA]"
                  >
                    Turn On Notifications
                  </Link>
                </div>
              </div>
            </div>
          </div>
          <div className="flex min-h-[28vh] flex-col items-center justify-center px-4 text-center">
            <div className="mb-3 text-slate-400 dark:text-white/85">
              <Bell className="h-10 w-10" />
            </div>
            <p className="text-[16px] font-extrabold text-slate-900 dark:text-white">No Notifications</p>
            <p className="font-ui-oblique mt-1.5 max-w-xs text-xs text-slate-500 dark:text-slate-300">
              {t.notifications.empty}
            </p>
          </div>
        </div>
      ) : !error ? (
        <div className="space-y-2.5">
          {notices.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm transition hover:ring-2 hover:ring-[#00653B]/25 dark:bg-[#313235]"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]">
                  {item.kind === "service" ? (
                    <Clock className="h-4 w-4" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span dir="ltr" className="font-mono text-[11px] font-semibold text-slate-500">
                      {item.code}
                    </span>
                    <span className="rounded-full bg-[#0B6E4F]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0B6E4F] dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]">
                      {item.status}
                    </span>
                  </div>
                  <h2 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {item.kind === "service"
                      ? t.notifications.serviceCategory
                      : t.notifications.permitCategory}{" "}
                    • {new Date(item.date).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B6E4F]/60 dark:text-[#7DD3AC]/60" />
            </Link>
          ))}
        </div>
      ) : null}
        </>
      )}
    </div>
  );
}
