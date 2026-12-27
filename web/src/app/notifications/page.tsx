"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCircle2, Clock, Loader2, LogIn, ShieldCheck } from "lucide-react";
import {
  fetchDirectoryRecords,
  fetchMyServices,
  type DirectoryRecordItem,
  type ServiceRequestItem,
} from "@/lib/api";
import { getAuthToken } from "@/lib/storage";
import { useLang } from "@/components/LanguageContext";
import { ApkAssetIcon } from "@/components/ApkAssetIcon";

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
    return (
      <div className="flex min-h-[35vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#0B6E4F] dark:text-[#7DD3AC]" />
      </div>
    );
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
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="aero-pattern rounded-3xl bg-[#0B6E4F] p-6 text-white shadow-sm dark:bg-[#09593F]">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
            <ApkAssetIcon name="bell.svg" size={20} className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold">Inbox</h1>
            <p className="mt-0.5 text-xs text-emerald-100">{t.notifications.subtitle}</p>
          </div>
        </div>
      </div>

      {/* Inbox two-tab bar matching video 02:18–02:23 */}
      <div className="grid grid-cols-2 border-b border-slate-200 dark:border-white/10">
        <button
          type="button"
          onClick={() => setActiveTab("notifications")}
          className={`border-b-2 py-2.5 text-sm font-semibold transition ${
            activeTab === "notifications"
              ? "border-[#006B44] text-[#006B44] dark:border-[#7DD3AC] dark:text-[#7DD3AC]"
              : "border-transparent text-slate-500 dark:text-slate-400"
          }`}
        >
          Notifications
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("announcements")}
          className={`border-b-2 py-2.5 text-sm font-semibold transition ${
            activeTab === "announcements"
              ? "border-[#006B44] text-[#006B44] dark:border-[#7DD3AC] dark:text-[#7DD3AC]"
              : "border-transparent text-slate-500 dark:text-slate-400"
          }`}
        >
          Announcements
        </button>
      </div>

      {activeTab === "announcements" ? (
        <div className="rounded-2xl bg-white p-10 text-center shadow-[0_1px_4px_rgba(0,0,0,0.04)] dark:bg-[#242827]">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DFF0E7] text-[#006B44] dark:bg-[#171A19] dark:text-[#7DD3AC]">
            <Bell className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">No Announcements</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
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
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500 dark:border-white/10 dark:bg-[#242827] dark:text-slate-400">
          {t.notifications.empty}
        </div>
      ) : !error ? (
        <div className="space-y-2.5">
          {notices.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-[#0B6E4F]/40 dark:border-white/10 dark:bg-[#242827]"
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
