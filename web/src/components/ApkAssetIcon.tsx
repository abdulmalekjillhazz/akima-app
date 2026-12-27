import { APK_ICON_SVGS } from "./ApkIconSvgData";

export type ApkIconName =
  | "bell.svg"
  | "card.svg"
  | "chat_assist.svg"
  | "family.svg"
  | "fingerprint.svg"
  | "history.svg"
  | "kaaba.svg"
  | "kiosk.svg"
  | "lock_stars.svg"
  | "newborn.svg"
  | "passport.svg"
  | "person.svg"
  | "photo_card.svg"
  | "qa_accident.svg"
  | "qa_car.svg"
  | "qa_photo.svg"
  | "qa_weapon.svg"
  | "qr_scan.svg"
  | "report_accident.svg"
  | "services.svg"
  | "setting.svg"
  | "sparkle.svg"
  | "travel.svg";

export function ApkAssetIcon({
  name,
  size = 24,
  className = "",
}: {
  name: ApkIconName;
  size?: number;
  className?: string;
}) {
  const spec = APK_ICON_SVGS[name];
  if (!spec) return null;

  const hasColorClass = /\btext-/.test(className);
  const colorClass = hasColorClass ? "" : "text-[#00653B] dark:text-[#B3E2CA]";

  return (
    <svg
      viewBox={spec.viewBox}
      width={size}
      height={size}
      aria-hidden="true"
      fill={spec.mode === "stroke" ? "none" : "currentColor"}
      stroke={spec.mode === "stroke" ? "currentColor" : undefined}
      strokeWidth={spec.strokeWidth}
      strokeLinecap={spec.mode === "stroke" ? "round" : undefined}
      strokeLinejoin={spec.mode === "stroke" ? "round" : undefined}
      className={`${colorClass} ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: spec.inner }}
    />
  );
}
