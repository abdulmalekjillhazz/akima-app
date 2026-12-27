"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  Search,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import {
  createServiceRequest,
  deleteServiceRequest,
  fetchCurrentUser,
  fetchMyServices,
  updateServiceRequest,
  type AeroUser,
  type ServiceRequestItem,
  type ServiceStatus,
  type ServiceType,
} from "@/lib/api";
import { clearAuthSession, getAuthToken, getStoredUser, updateStoredUser } from "@/lib/storage";
import { useLang } from "@/components/LanguageContext";
import { ApkAssetIcon } from "@/components/ApkAssetIcon";

const STATUS_BADGE: Record<ServiceStatus, string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300",
  approved: "bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300",
  completed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300",
  cancelled: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400",
};

export default function DashboardPage() {
  const { t } = useLang();
  const router = useRouter();
  const [user, setUser] = useState<AeroUser | null>(null);
  const [services, setServices] = useState<ServiceRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [serviceType, setServiceType] = useState<ServiceType>("gate_assistance");
  const [title, setTitle] = useState("");
  const [flightNumber, setFlightNumber] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [notes, setNotes] = useState("");

  const loadDashboard = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }

    const cached = getStoredUser();
    if (cached) setUser(cached);

    try {
      const [meRes, srvRes] = await Promise.all([
        fetchCurrentUser(token),
        fetchMyServices(token),
      ]);
      setUser(meRes.user);
      updateStoredUser(meRes.user);
      setServices(srvRes.items);
    } catch (err) {
      clearAuthSession();
      setUser(null);
      setError(err instanceof Error ? err.message : "Session expired.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const openModalForService = (
    type: ServiceType,
    requestTitle: string = t.dashboard.services[type].title,
  ) => {
    setServiceType(type);
    setTitle(requestTitle);
    setFlightNumber("");
    setScheduledDate("");
    setNotes("");
    setError(null);
    setModalOpen(true);
  };

  const selectPublicService = (type: ServiceType, title: string) => {
    if (!user) {
      router.push("/login");
      return;
    }

    openModalForService(type, title);
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAuthToken();
    if (!token) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await createServiceRequest(token, {
        serviceType,
        title,
        flightNumber,
        scheduledDate,
        notes,
      });
      setServices((prev) => [res.item, ...prev]);
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create request.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, status: ServiceStatus) => {
    const token = getAuthToken();
    if (!token) return;
    setError(null);
    try {
      const res = await updateServiceRequest(token, id, { status });
      setServices((prev) => prev.map((item) => (item.id === id ? res.item : item)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update request.");
    }
  };

  const handleDelete = async (id: string) => {
    const token = getAuthToken();
    if (!token) return;
    setError(null);
    try {
      await deleteServiceRequest(token, id);
      setServices((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete request.");
    }
  };

  const publicServiceCards: {
    type: ServiceType;
    title: string;
    renderIcon: () => React.ReactNode;
  }[] = [
    {
      type: "certificate_issue",
      title: t.dashboard.catalogueServices.registerNewborn,
      renderIcon: () => <ApkAssetIcon name="newborn.svg" size={40} className="h-10 w-10" />,
    },
    {
      type: "flight_checkin",
      title: t.dashboard.catalogueServices.renewDrivingLicense,
      renderIcon: () => <ApkAssetIcon name="card.svg" size={40} className="h-10 w-10" />,
    },
    {
      type: "id_renewal",
      title: t.dashboard.catalogueServices.renewResidentId,
      renderIcon: () => <ApkAssetIcon name="card.svg" size={40} className="h-10 w-10" />,
    },
    {
      type: "lounge_access",
      title: t.dashboard.catalogueServices.authenticationServices,
      renderIcon: () => <ApkAssetIcon name="fingerprint.svg" size={40} className="h-10 w-10" />,
    },
    {
      type: "address_update",
      title: t.dashboard.catalogueServices.updateResident,
      renderIcon: () => <ApkAssetIcon name="photo_card.svg" size={40} className="h-10 w-10" />,
    },
    {
      type: "support_ticket",
      title: t.dashboard.catalogueServices.reportMinorAccident,
      renderIcon: () => <ApkAssetIcon name="report_accident.svg" size={40} className="h-10 w-10" />,
    },
    {
      type: "gate_assistance",
      title: t.dashboard.catalogueServices.updateResidentPhoto,
      renderIcon: () => <ApkAssetIcon name="qa_photo.svg" size={40} className="h-10 w-10" />,
    },
    {
      type: "travel_permit",
      title: t.dashboard.catalogueServices.updatePassportInformation,
      renderIcon: () => <ApkAssetIcon name="passport.svg" size={40} className="h-10 w-10" />,
    },
  ];

  const normalizedSearch = searchQuery.trim().toLocaleLowerCase();
  const visiblePublicCards = publicServiceCards.filter(({ title }) =>
    title.toLocaleLowerCase().includes(normalizedSearch),
  );

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#006B44] dark:text-[#7DD3AC]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <section className="-mx-4 -mt-5 bg-white px-4 pb-4 pt-6 dark:bg-[#191919]">
        <div className="mx-auto max-w-lg">
          <h1 className="text-[22px] font-bold text-slate-900 dark:text-white">
            {t.dashboard.myServicesTitle}
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-lg space-y-4 pt-1">
        <label className="flex h-12 items-center gap-3 rounded-2xl bg-[#F5F6FA] px-4 text-slate-500 dark:bg-[#313235] dark:text-slate-300">
          <Search className="h-5 w-5 shrink-0 text-[#00653B] dark:text-[#B3E2CA]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            aria-label={t.dashboard.searchByService}
            placeholder={t.dashboard.searchByService}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-500 dark:placeholder:text-slate-400"
          />
        </label>
        <div className="grid grid-cols-2 gap-3.5">
          {visiblePublicCards.map(({ type, title, renderIcon }) => (
            <button
              key={type}
              type="button"
              onClick={() => selectPublicService(type, title)}
              className="flex min-h-[114px] flex-col justify-between rounded-2xl border border-slate-100 bg-white p-4 text-start shadow-[0_2px_10px_rgba(0,0,0,0.025)] transition hover:ring-2 hover:ring-[#00653B]/20 active:scale-[0.98] dark:border-[#484C50] dark:bg-[#313235]"
            >
              <div className="text-[#00653B] dark:text-[#B3E2CA]">
                {renderIcon()}
              </div>
              <div className="text-[13.5px] font-semibold text-slate-900 dark:text-white">
                {title}
              </div>
            </button>
          ))}
          {visiblePublicCards.length === 0 && (
            <p className="col-span-2 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {t.dashboard.noServicesMatch}
            </p>
          )}
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Submitted Requests Tracker */}
      {user && (
        <section className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <h2 className="text-[17px] font-bold text-slate-900 dark:text-white">
            {t.dashboard.myRequests} ({services.length})
          </h2>
          <button
            type="button"
            onClick={() => openModalForService("support_ticket")}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-[#006B44] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#005536] active:scale-[0.99]"
          >
            <ApkAssetIcon name="chat_assist.svg" size={14} className="h-3.5 w-3.5" />
            {t.dashboard.newRequestTitle}
          </button>
        </div>

        {services.length === 0 ? (
          <div className="rounded-2xl bg-white p-6 text-center text-xs text-slate-500 shadow-[0_1px_4px_rgba(0,0,0,0.04)] dark:bg-[#242827] dark:text-slate-400">
            {t.dashboard.noRequests}
          </div>
        ) : (
          <div className="space-y-3">
            {services.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-white p-4 shadow-[0_1px_4px_rgba(0,0,0,0.04)] dark:bg-[#242827]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        dir="ltr"
                        className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400"
                      >
                        {item.referenceCode}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-[#171A19] dark:text-slate-300">
                        {t.dashboard.services[item.serviceType]?.title || item.serviceType}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[item.status]}`}
                      >
                        {t.dashboard.statuses[item.status]}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold">{item.title}</h3>
                    {(item.flightNumber || item.scheduledDate) && (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {item.flightNumber ? `${t.dashboard.flightLabel} ${item.flightNumber}` : ""}
                        {item.flightNumber && item.scheduledDate ? " • " : ""}
                        <span dir="ltr">{item.scheduledDate || ""}</span>
                      </p>
                    )}
                    {item.notes && (
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{item.notes}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    title="Delete request"
                    className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-2.5 dark:border-white/10">
                  {user.role === "admin" && item.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(item.id, "approved")}
                      className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-3 py-1.5 text-[11px] font-semibold text-sky-700 hover:bg-sky-100 dark:bg-sky-950/50 dark:text-sky-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> {t.dashboard.approve}
                    </button>
                  )}
                  {user.role === "admin" &&
                    item.status !== "completed" &&
                    item.status !== "cancelled" && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(item.id, "completed")}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-[#006B44] hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-[#7DD3AC]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> {t.dashboard.complete}
                      </button>
                    )}
                  {item.status !== "cancelled" && item.status !== "completed" && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(item.id, "cancelled")}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-200 dark:bg-[#171A19] dark:text-slate-300"
                    >
                      <XCircle className="h-3.5 w-3.5" /> {t.dashboard.cancelReq}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        </section>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleCreateService}
            className="w-full max-w-md space-y-3.5 rounded-3xl bg-white p-5 shadow-2xl dark:bg-[#242827]"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-white/10">
              <h2 className="text-base font-bold text-[#006B44] dark:text-[#7DD3AC]">
                {title || t.dashboard.services[serviceType].title}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.dashboard.serviceCategory}
              </label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value as ServiceType)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#006B44] dark:border-white/10 dark:bg-[#171A19]"
              >
                {(Object.keys(t.dashboard.services) as ServiceType[]).map((key) => (
                  <option key={key} value={key}>
                    {t.dashboard.services[key].title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.dashboard.requestTitle}
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.dashboard.requestTitlePlaceholder}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#006B44] dark:border-white/10 dark:bg-[#171A19]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.dashboard.flightNo}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={flightNumber}
                  onChange={(e) => setFlightNumber(e.target.value)}
                  placeholder="REF-104"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm uppercase outline-none focus:border-[#006B44] dark:border-white/10 dark:bg-[#171A19]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.dashboard.date}
                </label>
                <input
                  type="date"
                  dir="ltr"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#006B44] dark:border-white/10 dark:bg-[#171A19]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.dashboard.notes}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.dashboard.notesPlaceholder}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#006B44] dark:border-white/10 dark:bg-[#171A19]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#006B44] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#005536] active:scale-[0.99] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {t.dashboard.saveRequest}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
