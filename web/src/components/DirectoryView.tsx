"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Loader2,
  LogIn,
  PauseCircle,
  Plus,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { NavFamilyIcon, NavWorkersIcon } from "@/components/PortalIcons";
import {
  createDirectoryRecord,
  deleteDirectoryRecord,
  fetchDirectoryRecords,
  updateDirectoryStatus,
  type DirectoryCategory,
  type DirectoryRecordItem,
  type DirectoryStatus,
} from "@/lib/api";
import { getAuthToken, getStoredUser } from "@/lib/storage";
import { useLang } from "@/components/LanguageContext";

const STATUS_STYLE: Record<DirectoryStatus, string> = {
  active: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300",
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300",
  suspended: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400",
};

export function DirectoryView({ category }: { category: DirectoryCategory }) {
  const { t } = useLang();
  const isFamily = category === "family";
  const HeaderIcon = isFamily ? NavFamilyIcon : NavWorkersIcon;
  const options = isFamily ? t.directory.familyRelations : t.directory.workerRoles;

  const [hasToken, setHasToken] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [items, setItems] = useState<DirectoryRecordItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [relationOrRole, setRelationOrRole] = useState<string>(options[0] || "");
  const [documentRef, setDocumentRef] = useState("");
  const [nationality, setNationality] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    setRelationOrRole(options[0] || "");
  }, [options]);

  const loadRecords = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setHasToken(false);
      setLoading(false);
      return;
    }

    setHasToken(true);
    setIsAdmin(getStoredUser()?.role === "admin");
    setLoading(true);
    setError(null);
    try {
      const res = await fetchDirectoryRecords(token, category);
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load records.");
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAuthToken();
    if (!token) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await createDirectoryRecord(token, {
        category,
        fullName,
        relationOrRole: relationOrRole || options[0] || "Member",
        documentRef,
        nationality,
      });
      setItems((prev) => [res.item, ...prev]);
      setFullName("");
      setDocumentRef("");
      setNationality("");
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save record.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: DirectoryStatus) => {
    const token = getAuthToken();
    if (!token) return;
    setError(null);
    try {
      const res = await updateDirectoryStatus(token, id, nextStatus);
      setItems((prev) => prev.map((it) => (it.id === id ? res.item : it)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update record.");
    }
  };

  const handleDelete = async (id: string) => {
    const token = getAuthToken();
    if (!token) return;
    setError(null);
    try {
      await deleteDirectoryRecord(token, id);
      setItems((prev) => prev.filter((it) => it.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove record.");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[35vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#006B44] dark:text-[#7DD3AC]" />
      </div>
    );
  }

  if (!hasToken) {
    return (
      <div className="mx-auto max-w-md rounded-2xl bg-white p-6 text-center shadow-sm dark:bg-[#242827]">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#006B44]/10 text-[#006B44] dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]">
          <HeaderIcon className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-bold">
          {isFamily ? t.directory.familyTitle : t.directory.workerTitle}
        </h1>
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {t.directory.signInDesc}
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#006B44] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#005536]"
        >
          <LogIn className="h-4 w-4" /> {t.dashboard.goToSignIn}
        </Link>
      </div>
    );
  }

  const activeCount = items.filter((i) => i.status === "active").length;
  const pendingCount = items.filter((i) => i.status === "pending").length;
  const q = searchQuery.trim().toLocaleLowerCase();
  const filteredItems = items.filter(
    (rec) =>
      !q ||
      rec.fullName.toLocaleLowerCase().includes(q) ||
      rec.permitCode.toLocaleLowerCase().includes(q) ||
      (rec.documentRef || "").toLocaleLowerCase().includes(q),
  );

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-[0_1px_4px_rgba(0,0,0,0.04)] dark:border dark:border-[#484C50] dark:bg-[#313235]">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#00653B]/10 text-[#00653B] dark:bg-[#B3E2CA]/15 dark:text-[#B3E2CA]">
            <HeaderIcon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white">
              {isFamily ? t.directory.familyTitle : t.directory.workerTitle}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.directory.totalLabel}: {items.length} • {t.directory.activeLabel}: {activeCount} •{" "}
              {t.directory.pendingLabel}: {pendingCount}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#006B44] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#005536]"
        >
          <Plus className="h-3.5 w-3.5" />
          {isFamily ? t.directory.addFamilyTitle : t.directory.addWorkerTitle}
        </button>
      </div>

      <label className="flex h-12 items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 text-slate-500 shadow-[0_1px_4px_rgba(0,0,0,0.03)] dark:border-[#484C50] dark:bg-[#313235] dark:text-slate-300">
        <Search className="h-5 w-5 shrink-0 text-[#00653B] dark:text-[#B3E2CA]" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name, ID"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
        />
      </label>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      {filteredItems.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center shadow-[0_1px_4px_rgba(0,0,0,0.04)] dark:border dark:border-[#484C50] dark:bg-[#313235]">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DFF0E7] text-[#00653B] dark:bg-[#191919] dark:text-[#B3E2CA]">
            <HeaderIcon className="h-7 w-7" />
          </div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {isFamily ? t.directory.emptyFamily : t.directory.emptyWorker}
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#006B44] px-4 py-2 text-xs font-semibold text-white hover:bg-[#005536]"
          >
            <Plus className="h-3.5 w-3.5" />
            {isFamily ? t.directory.addFamilyTitle : t.directory.addWorkerTitle}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((rec) => (
            <div
              key={rec.id}
              className="rounded-2xl bg-white p-4 shadow-[0_1px_4px_rgba(0,0,0,0.04)] dark:bg-[#242827]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-sky-50 text-[#006B44] dark:border-white/10 dark:bg-[#171A19] dark:text-[#7DD3AC]">
                    <UserRound className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        dir="ltr"
                        className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:bg-[#171A19] dark:text-slate-300"
                      >
                        {rec.permitCode}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[rec.status]}`}
                      >
                        {t.directory.statuses[rec.status]}
                      </span>
                    </div>
                    <h2 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                      {rec.fullName}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {rec.relationOrRole}
                      {rec.nationality ? ` • ${rec.nationality}` : ""}
                      {rec.documentRef ? ` • ${rec.documentRef}` : ""}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5 dark:border-white/10">
                {isAdmin && rec.status !== "active" && (
                  <button
                    type="button"
                    onClick={() => void handleStatusChange(rec.id, "active")}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#006B44]/10 px-2.5 py-1 text-[11px] font-semibold text-[#006B44] hover:bg-[#006B44]/20 dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]"
                  >
                    <CheckCircle2 className="h-3 w-3" /> {t.directory.activate}
                  </button>
                )}
                {isAdmin && rec.status === "active" && (
                  <button
                    type="button"
                    onClick={() => void handleStatusChange(rec.id, "suspended")}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300"
                  >
                    <PauseCircle className="h-3 w-3" /> {t.directory.suspend}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleDelete(rec.id)}
                  className="ms-auto inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300"
                >
                  <Trash2 className="h-3 w-3" /> {t.directory.remove}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md space-y-4 rounded-3xl bg-white p-5 shadow-2xl dark:bg-[#242827]"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-white/10">
              <h2 className="text-base font-bold text-[#006B44] dark:text-[#7DD3AC]">
                {isFamily ? t.directory.addFamilyTitle : t.directory.addWorkerTitle}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.directory.fullNameLabel}
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={
                  isFamily ? t.directory.familyNamePlaceholder : t.directory.workerNamePlaceholder
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#006B44] dark:border-white/10 dark:bg-[#171A19]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {isFamily ? t.directory.relationLabel : t.directory.roleLabel}
              </label>
              <select
                value={relationOrRole}
                onChange={(e) => setRelationOrRole(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#006B44] dark:border-white/10 dark:bg-[#171A19]"
              >
                {options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.directory.docRefLabel}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={documentRef}
                  onChange={(e) => setDocumentRef(e.target.value.toUpperCase())}
                  placeholder={t.directory.docRefPlaceholder}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs uppercase outline-none focus:border-[#006B44] dark:border-white/10 dark:bg-[#171A19]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.directory.nationalityLabel}
                </label>
                <input
                  type="text"
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  placeholder={t.directory.nationalityPlaceholder}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#006B44] dark:border-white/10 dark:bg-[#171A19]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#006B44] py-2.5 text-sm font-semibold text-white transition hover:bg-[#005536] disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {t.directory.saveBtn}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
