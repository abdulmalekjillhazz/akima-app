"use client";

import React from "react";
import { UserRound } from "lucide-react";
import type { AeroUser, UserAssetItem } from "@/lib/api";
import { ProtectedAssetImage } from "@/components/ProtectedAssetImage";
import { QrPreview } from "@/components/QrPreview";

const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

function toArabicDigits(value: string): string {
  return value.replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

function formatCardDateArabic(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "—";
  // Convert DD/MM/YYYY -> YYYY/MM/DD to match Saudi Iqama layout, or preserve YYYY/MM/DD
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
  const normalized = dmy
    ? `${dmy[3]}/${dmy[2].padStart(2, "0")}/${dmy[1].padStart(2, "0")}`
    : trimmed.replace(/-/g, "/");
  return toArabicDigits(normalized);
}

function generateDeterministicBars(seed: string): { x: number; w: number }[] {
  const bars: { x: number; w: number }[] = [];
  const text = seed || "2615434277";
  let x = 2;
  // Guard bars left
  bars.push({ x, w: 1.5 });
  x += 3;
  bars.push({ x, w: 1.5 });
  x += 3.5;

  for (let i = 0; i < 24; i += 1) {
    const code = text.charCodeAt(i % text.length) + i * 7;
    const width = (code % 3) === 0 ? 2.6 : (code % 2) === 0 ? 1.8 : 1.1;
    const gap = ((code >> 1) % 2) === 0 ? 1.6 : 2.5;
    if (x + width > 110) break;
    bars.push({ x, w: width });
    x += width + gap;
  }

  // Guard bars right
  bars.push({ x: 113, w: 1.5 });
  bars.push({ x: 116, w: 1.5 });
  return bars;
}

interface ResidentIdCardProps {
  user: AeroUser;
  token: string;
  photoAsset?: UserAssetItem;
  qrContent: string;
  className?: string;
}

export function ResidentIdCard({
  user,
  token,
  photoAsset,
  qrContent,
  className = "",
}: ResidentIdCardProps) {
  const d = user.details || {};
  const idNumber = user.userId || user.passCode || "";
  const idNumberAr = toArabicDigits(idNumber);
  const versionAr = toArabicDigits(d.idVersion?.trim() || "1");
  const fullNameEn = (user.fullName || "").toUpperCase();
  const fullNameAr = d.fullNameAr?.trim() || user.fullName || "";
  const expiryAr = formatCardDateArabic(d.idExpiry);
  const dobAr = formatCardDateArabic(d.dateOfBirth);
  const birthPlaceAr = d.birthPlaceAr?.trim() || d.birthCountry?.trim() || "—";
  const nationalityAr = d.nationalityAr?.trim() || d.birthCountry?.trim() || "—";
  const religionAr = d.religionAr?.trim() || d.religion?.trim() || "—";
  const occupationAr = d.occupationAr?.trim() || d.occupation?.trim() || "—";
  const sponsorIdAr = d.sponsorId?.trim() ? toArabicDigits(d.sponsorId.trim()) : "—";
  const issuePlaceAr = d.idIssuePlaceAr?.trim() || "موقع بوابة الوزارة الالكترونية";
  const workRegionAr = d.workRegionAr?.trim() || d.birthCity?.trim() || "—";
  const sponsorNameAr = d.sponsorNameAr?.trim() || d.sponsorName?.trim() || "—";
  const bars = generateDeterministicBars(idNumber);

  return (
    <div
      dir="rtl"
      className={`company-id-card relative aspect-[1.586/1] w-full select-none overflow-hidden rounded-[14px] text-[#111827] shadow-[0_6px_22px_rgba(0,0,0,0.28)] ${className}`}
    >
      {/* Subtle Saudi Ministry watermark in center */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.14]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/absher/images/ministry_logo.png"
          alt=""
          className="h-[66%] w-auto object-contain sepia saturate-150 hue-rotate-[8deg]"
        />
      </div>

      {/* Bottom subtle wavy guilloche strip */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[10%] opacity-20"
        style={{
          backgroundImage:
            "repeating-linear-gradient(60deg, #94a3b8 0px, #94a3b8 1px, transparent 1px, transparent 5px), repeating-linear-gradient(-60deg, #94a3b8 0px, #94a3b8 1px, transparent 1px, transparent 5px)",
        }}
      />

      <div className="relative z-10 flex h-full flex-col justify-between px-[3.5%] pb-[2.6%] pt-[2.8%]">
        {/* Header Row */}
        <div className="flex items-start justify-between">
          {/* Top-right in RTL: Ministry calligraphy + Emblem */}
          <div className="flex items-center gap-1.5">
            <div className="text-right leading-[1.05]">
              <div className="font-card-value text-[9px] font-bold tracking-tight text-[#8E8744] sm:text-[10.5px]">
                المملكة العربية السعودية
              </div>
              <div className="font-card-value text-[9.5px] font-bold text-[#8E8744] sm:text-[11px]">
                وزارة الداخلية
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/absher/images/ministry_logo.png"
              alt="Ministry of Interior"
              className="h-8 w-8 object-contain opacity-90 sepia saturate-[1.3] hue-rotate-[6deg] sm:h-10 sm:w-10"
            />
          </div>

          {/* Top-left in RTL: Resident ID Arabic title + Copy Version */}
          <div className="pt-0.5 text-left">
            <div className="font-card-value text-[13px] font-extrabold leading-none text-[#9B8B46] sm:text-[15px]">
              هوية مقيم
            </div>
            <div className="font-card-label mt-1 text-[8.5px] font-bold text-[#9B8B46] sm:text-[10px]">
              رقم النسخة <span className="ms-1 text-[#292524]">{versionAr}</span>
            </div>
          </div>
        </div>

        {/* Main Body: Right Info Grid + Left Photo/QR/Barcode */}
        <div className="mt-1 flex flex-1 items-stretch gap-[2.8%] overflow-hidden">
          {/* Right Details Column (RTL) */}
          <div className="flex min-w-0 flex-1 flex-col justify-between py-[0.5%]">
            {/* Name header */}
            <div className="leading-[1.15]">
              <div className="font-card-value truncate text-[10.5px] font-bold text-[#111827] sm:text-[12px]">
                {fullNameAr}
              </div>
              <div
                dir="ltr"
                className="font-card-english truncate text-right text-[9.5px] font-semibold tracking-wide text-[#111827] sm:text-[11px]"
              >
                {fullNameEn}
              </div>
            </div>

            {/* Structured Fields matching media_1798633951119_fb649f22.png */}
            <div className="mt-[2px] space-y-[1.5px] text-[7.6px] leading-[1.22] sm:space-y-[2.5px] sm:text-[9px]">
              {/* Row 1: ID No + Expiry */}
              <div className="grid grid-cols-12 gap-1">
                <div className="col-span-7 flex items-baseline gap-1 truncate">
                  <span className="font-card-label shrink-0 text-[#8D8578]">رقم الهوية:</span>
                  <span className="font-card-value font-bold text-[#111827]">{idNumberAr}</span>
                </div>
                <div className="col-span-5 flex items-baseline gap-1 truncate">
                  <span className="font-card-label shrink-0 text-[#8D8578]">تاريخ الانتهاء:</span>
                  <span className="font-card-value font-bold text-[#111827]">{expiryAr}</span>
                </div>
              </div>

              {/* Row 2: DOB + Birth Place */}
              <div className="grid grid-cols-12 gap-1">
                <div className="col-span-7 flex items-baseline gap-1 truncate">
                  <span className="font-card-label shrink-0 text-[#8D8578]">تاريخ الميلاد:</span>
                  <span className="font-card-value font-bold text-[#111827]">{dobAr}</span>
                </div>
                <div className="col-span-5 flex items-baseline gap-1 truncate">
                  <span className="font-card-label shrink-0 text-[#8D8578]">مكان الميلاد:</span>
                  <span className="font-card-value font-bold text-[#111827]">{birthPlaceAr}</span>
                </div>
              </div>

              {/* Row 3: Nationality + Religion */}
              <div className="grid grid-cols-12 gap-1">
                <div className="col-span-7 flex items-baseline gap-1 truncate">
                  <span className="font-card-label shrink-0 text-[#8D8578]">الجنسية:</span>
                  <span className="font-card-value font-bold text-[#111827]">{nationalityAr}</span>
                </div>
                <div className="col-span-5 flex items-baseline gap-1 truncate">
                  <span className="font-card-label shrink-0 text-[#8D8578]">الديانة:</span>
                  <span className="font-card-value font-bold text-[#111827]">{religionAr}</span>
                </div>
              </div>

              {/* Row 4: Occupation */}
              <div className="flex items-baseline gap-1 truncate">
                <span className="font-card-label shrink-0 text-[#8D8578]">المهنة:</span>
                <span className="font-card-value truncate font-bold text-[#111827]">
                  {occupationAr}
                </span>
              </div>

              {/* Row 5: Employer ID */}
              <div className="flex items-baseline gap-1 truncate">
                <span className="font-card-label shrink-0 text-[#8D8578]">هوية صاحب العمل:</span>
                <span className="font-card-value font-bold text-[#111827]">{sponsorIdAr}</span>
              </div>

              {/* Row 6: Place of Issue */}
              <div className="flex items-baseline gap-1 truncate">
                <span className="font-card-label shrink-0 text-[#8D8578]">مكان الإصدار:</span>
                <span className="font-card-value truncate font-bold text-[#111827]">
                  {issuePlaceAr}
                </span>
              </div>

              {/* Row 7: Work Location */}
              <div className="flex items-baseline gap-1 truncate">
                <span className="font-card-label shrink-0 text-[#8D8578]">مكان العمل:</span>
                <span className="font-card-value truncate font-bold text-[#111827]">
                  {workRegionAr}
                </span>
              </div>

              {/* Row 8: Employer Name */}
              <div className="flex items-baseline gap-1 truncate">
                <span className="font-card-label shrink-0 text-[#8D8578]">اسم صاحب العمل:</span>
                <span className="font-card-value truncate font-bold text-[#111827]">
                  {sponsorNameAr}
                </span>
              </div>
            </div>
          </div>

          {/* Left Photo + QR + Barcode Column */}
          <div className="flex w-[26.5%] shrink-0 flex-col items-center justify-between pt-[1%]">
            <div className="aspect-[0.82/1] w-[86%] overflow-hidden rounded-[2px] border border-black/15 bg-white shadow-xs">
              {photoAsset ? (
                <ProtectedAssetImage
                  token={token}
                  assetId={photoAsset.id}
                  revision={photoAsset.updatedAt}
                  alt={fullNameEn}
                  unavailableText=""
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-slate-200 text-slate-500">
                  <UserRound className="h-7 w-7" />
                </div>
              )}
            </div>

            {/* QR + Arabic caption */}
            <div className="flex w-full items-center justify-center gap-1 pt-0.5">
              <div className="font-card-label text-right text-[5.3px] font-bold leading-[1.15] text-[#111827] sm:text-[6.2px]">
                <div>يجب التحقق</div>
                <div>من الرمز السريع</div>
                <div>قبل اعتماد</div>
                <div>التعامل مع الهوية</div>
              </div>
              <div className="shrink-0 rounded-[2px] bg-white p-[1.5px] shadow-2xs">
                <QrPreview value={qrContent} size={32} compact showBrandCenter />
              </div>
            </div>

            {/* Crisp 1D Barcode */}
            <div className="mt-0.5 flex h-[11px] w-[78%] items-center justify-center rounded-[1px] bg-white px-1 py-[1px]">
              <svg viewBox="0 0 120 14" className="h-full w-full" aria-hidden="true">
                {bars.map((bar, idx) => (
                  <rect key={idx} x={bar.x} y={0} width={bar.w} height={14} fill="#111827" />
                ))}
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
