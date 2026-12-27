"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Clock, Loader2, Search } from "lucide-react";
import { fetchLocations, type LocationItem } from "@/lib/api";
import { useLang } from "@/components/LanguageContext";
import { ApkAssetIcon } from "@/components/ApkAssetIcon";

export default function LocationsPage() {
  const { lang, t } = useLang();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<LocationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLocations = useCallback(async (q: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchLocations(q);
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load locations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLocations("");
  }, [loadLocations]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    void loadLocations(query);
  };

  return (
    <div className="space-y-5">
      <div className="aero-pattern rounded-3xl bg-[#0B6E4F] p-6 text-white shadow-sm dark:bg-[#09593F]">
        <h1 className="text-xl font-bold">{t.locations.title}</h1>
        <p className="mt-1 text-xs text-emerald-100">{t.locations.subtitle}</p>

        <form onSubmit={handleSearch} className="mt-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-emerald-100" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.locations.searchPlaceholder}
              className="w-full rounded-xl border border-white/20 bg-white/15 py-2 pl-9 pr-3 text-xs text-white placeholder:text-emerald-100/80 outline-none focus:bg-white/20"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#0B6E4F] hover:bg-emerald-50"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>
      </div>

      {loading ? (
        <div className="flex min-h-[25vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#0B6E4F] dark:text-[#7DD3AC]" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500 dark:border-white/10 dark:bg-[#242827] dark:text-slate-400">
          {t.locations.empty}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((loc) => (
            <div
              key={loc.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#242827]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#0B6E4F] dark:bg-emerald-950/60 dark:text-[#7DD3AC]">
                    <ApkAssetIcon name="kiosk.svg" size={20} className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold">
                      {lang === "ar" ? loc.nameAr : loc.nameEn}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {lang === "ar" ? loc.cityAr : loc.cityEn} • {loc.terminal}
                    </p>
                  </div>
                </div>
                <span
                  dir="ltr"
                  className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:bg-[#171A19] dark:text-slate-300"
                >
                  {loc.code}
                </span>
              </div>

              <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#7DD3AC]" />
                <span>
                  {t.locations.hours}: <span dir="ltr">{loc.hours}</span>
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {loc.services.map((srv) => (
                  <span
                    key={srv}
                    className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-[#0B6E4F] dark:bg-emerald-950/60 dark:text-[#7DD3AC]"
                  >
                    {srv}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
