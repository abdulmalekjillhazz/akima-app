"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, Search } from "lucide-react";
import { fetchLocations, type LocationItem } from "@/lib/api";
import { useLang } from "@/components/LanguageContext";
import { ApkAssetIcon } from "@/components/ApkAssetIcon";
import { BrandLoader } from "@/components/BrandLoader";

export default function LocationsPage() {
  const { lang, t, isRtl } = useLang();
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
    <div className="mx-auto max-w-lg space-y-5 pb-6" dir={isRtl ? "rtl" : "ltr"}>
      <div className="sticky top-0 z-20 -mx-4 -mt-5 flex items-center gap-3 bg-[#F4F6F8] px-4 py-3.5 dark:bg-[#191919]">
        <Link
          href="/"
          aria-label={t.login.back}
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#00653B] hover:bg-black/5 dark:text-[#B3E2CA] dark:hover:bg-white/10"
        >
          <ArrowLeft className={`h-5 w-5 ${isRtl ? "rotate-180" : ""}`} />
        </Link>
        <h1 className="font-ui-oblique text-[18px] font-bold text-slate-900 dark:text-white">
          {t.locations.title}
        </h1>
      </div>

      <p className="font-ui-oblique text-xs leading-relaxed text-slate-500 dark:text-slate-300">
        {t.locations.subtitle}
      </p>

      <form
        onSubmit={handleSearch}
        className="flex h-12 items-center gap-3 rounded-full bg-[#E9ECEF] px-4 text-slate-600 dark:bg-[#494B4E] dark:text-slate-200"
      >
        <Search className="h-5 w-5 shrink-0 text-slate-500 dark:text-slate-200" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.locations.searchPlaceholder}
          className="font-ui-oblique min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-500 dark:placeholder:text-slate-300"
        />
      </form>

      {loading ? (
        <BrandLoader label={t.login.loadingInfo} />
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      ) : items.length === 0 ? (
        <div className="flex min-h-[38vh] flex-col items-center justify-center px-4 text-center">
          <ApkAssetIcon name="kiosk.svg" size={48} className="h-12 w-12 text-slate-400 dark:text-slate-200" />
          <p className="font-ui-oblique mt-3 text-xs text-slate-500 dark:text-slate-300">
            {t.locations.empty}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((loc) => (
            <div
              key={loc.id}
              className="rounded-[16px] bg-white p-4 shadow-sm dark:bg-[#313235]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00653B]/10 text-[#00653B] dark:bg-[#B3E2CA]/15 dark:text-[#B3E2CA]">
                    <ApkAssetIcon name="kiosk.svg" size={20} className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      {lang === "ar" ? loc.nameAr : loc.nameEn}
                    </h2>
                    <p className="font-ui-oblique text-xs text-slate-500 dark:text-slate-300">
                      {lang === "ar" ? loc.cityAr : loc.cityEn} • {loc.terminal}
                    </p>
                  </div>
                </div>
                <span
                  dir="ltr"
                  className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:bg-[#191919] dark:text-slate-300"
                >
                  {loc.code}
                </span>
              </div>

              <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-300">
                <Clock className="h-3.5 w-3.5 text-[#00653B] dark:text-[#B3E2CA]" />
                <span className="font-ui-oblique">
                  {t.locations.hours}: <span dir="ltr">{loc.hours}</span>
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {loc.services.map((srv) => (
                  <span
                    key={srv}
                    className="font-ui-oblique rounded-full bg-[#00653B]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#00653B] dark:bg-[#B3E2CA]/15 dark:text-[#B3E2CA]"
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
