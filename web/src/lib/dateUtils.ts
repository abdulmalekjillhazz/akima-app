/**
 * Parse DD/MM/YYYY, YYYY/MM/DD, or ISO date strings and return true if strictly before today.
 */
export function isDocumentExpired(dateStr?: string | null): boolean {
  if (!dateStr) return false;
  const trimmed = dateStr.trim();
  if (!trimmed) return false;

  let parsed: Date | null = null;
  const ymdMatch = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(trimmed);
  const dmyMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]) - 1;
    const day = Number(ymdMatch[3]);
    parsed = new Date(year, month, day);
  } else if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]) - 1;
    const year = Number(dmyMatch[3]);
    parsed = new Date(year, month, day);
  } else {
    const iso = new Date(trimmed);
    if (!Number.isNaN(iso.getTime())) {
      parsed = iso;
    }
  }

  if (!parsed || Number.isNaN(parsed.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  parsed.setHours(0, 0, 0, 0);
  return parsed < today;
}
