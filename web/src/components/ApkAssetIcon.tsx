import Image from "next/image";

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
  className,
}: {
  name: ApkIconName;
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src={`/absher/icons/${name}`}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={className}
    />
  );
}
