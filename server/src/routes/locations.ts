import { Router, type Request, type Response } from "express";
import { getDatabaseStatus } from "../config/db";
import { Location } from "../models/Location";

const router = Router();

const DEFAULT_LOCATIONS = [
  {
    code: "RUH-HQ",
    nameEn: "Riyadh Main Service Center",
    nameAr: "مركز الخدمة الرئيسي — الرياض",
    cityEn: "Riyadh",
    cityAr: "الرياض",
    terminal: "Olaya Business District • Gate A",
    hours: "24/7",
    services: ["Member ID Activation", "QR Pass Verification", "Biometric Enrollment"],
  },
  {
    code: "JED-T1",
    nameEn: "Jeddah Western Operations Desk",
    nameAr: "مكتب عمليات جدة — الغربية",
    cityEn: "Jeddah",
    cityAr: "جدة",
    terminal: "King Abdulaziz Hub • Hall 1",
    hours: "24/7",
    services: ["Worker Permits", "Travel Clearances", "Card Renewal"],
  },
  {
    code: "DMM-EC",
    nameEn: "Dammam Eastern Region Center",
    nameAr: "مركز المنطقة الشرقية — الدمام",
    cityEn: "Dammam",
    cityAr: "الدمام",
    terminal: "Eastern Service Plaza • Zone C",
    hours: "07:00 – 23:00",
    services: ["Family Dependents", "Document Delivery", "Kiosk Support"],
  },
  {
    code: "DXB-T3",
    nameEn: "Regional Partner Travel Desk",
    nameAr: "مكتب خدمات السفر الإقليمي",
    cityEn: "Dubai",
    cityAr: "دبي",
    terminal: "Concourse B • Partner Desk",
    hours: "24/7",
    services: ["Priority Boarding", "Travel Clearances", "Member Support"],
  },
];

export async function seedDefaultLocationsIfEmpty(): Promise<void> {
  const count = await Location.countDocuments();
  if (count === 0) {
    await Location.insertMany(DEFAULT_LOCATIONS);
  }
}

router.get("/", async (req: Request, res: Response) => {
  const db = getDatabaseStatus();
  if (db.status !== "connected") {
    res.status(503).json({ ok: false, message: `Database unavailable (${db.status}).` });
    return;
  }

  try {
    await seedDefaultLocationsIfEmpty();
    const q = String(req.query.q || "").trim().toLowerCase();
    const all = await Location.find({ active: true }).sort({ code: 1 });
    const filtered = q
      ? all.filter(
          (loc) =>
            loc.code.toLowerCase().includes(q) ||
            loc.nameEn.toLowerCase().includes(q) ||
            loc.nameAr.includes(q) ||
            loc.cityEn.toLowerCase().includes(q) ||
            loc.cityAr.includes(q)
        )
      : all;

    res.json({
      ok: true,
      items: filtered.map((loc) => ({
        id: loc._id.toString(),
        code: loc.code,
        nameEn: loc.nameEn,
        nameAr: loc.nameAr,
        cityEn: loc.cityEn,
        cityAr: loc.cityAr,
        terminal: loc.terminal,
        hours: loc.hours,
        services: loc.services,
      })),
    });
  } catch (err) {
    console.error("[locations/list]", err);
    res.status(500).json({ ok: false, message: "Failed to load airport desks." });
  }
});

export default router;
