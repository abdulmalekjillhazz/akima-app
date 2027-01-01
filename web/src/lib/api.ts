import { CapacitorHttp } from "@capacitor/core";
import { getRuntimePlatform } from "./platform";
import { getCustomApiUrl } from "./storage";

const DEFAULT_NATIVE_API_URL = "https://akima-app.vercel.app";

class ApiHttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiHttpError";
  }
}

export interface ApiHealthResponse {
  ok: boolean;
  service: string;
  timestamp: string;
  database: {
    status: "connected" | "connecting" | "disconnected" | "not_configured";
    error: string | null;
  };
}

export interface UserProfileDetails {
  birthCity?: string;
  birthCountry?: string;
  dateOfBirth?: string;
  maritalStatus?: string;
  religion?: string;
  sponsorshipTransfers?: string;
  workPermit?: string;
  sponsorName?: string;
  sponsorId?: string;
  bloodType?: string;
  healthIssueDate?: string;
  healthExpiryDate?: string;
  hajjStatus?: string;
  lastHajjYear?: string;
  passportNumber?: string;
  passportType?: string;
  passportIssueDate?: string;
  passportExpiry?: string;
  passportIssueCity?: string;
  passportDeposit?: string;
  passportStatus?: string;
  idIssueDate?: string;
  idExpiry?: string;
  idVersion?: string;
  fullNameAr?: string;
  nationality?: string;
  nationalityAr?: string;
  birthPlaceAr?: string;
  religionAr?: string;
  occupation?: string;
  occupationAr?: string;
  idIssuePlaceAr?: string;
  workRegionAr?: string;
  sponsorNameAr?: string;
  licenseType?: string;
  licenseIssueDate?: string;
  licenseExpiry?: string;
  travelStatus?: string;
  borderNumber?: string;
}

export interface AeroUser {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  role: "traveler" | "crew" | "admin";
  passCode: string;
  phoneNumber?: string;
  isVerified: boolean;
  isSuspended?: boolean;
  biometricEnabled: boolean;
  adminOtpCode?: string;
  activeOtp?: {
    code: string;
    referenceId: string;
    expiresAt: string;
  } | null;
  details?: UserProfileDetails;
  createdAt: string;
}

export type UserAssetKind =
  | "profile-photo"
  | "id-card"
  | "driving-license"
  | "passport"
  | "visa";

export interface UserAssetItem {
  id: string;
  kind: UserAssetKind;
  originalName: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  bytes: number;
  createdAt: string;
  updatedAt: string;
}

export interface GlobalAssetItem {
  id: string;
  key: "default-qr";
  originalName: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  bytes: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAssetItem extends UserAssetItem {
  owner: {
    id: string;
    fullName: string;
    email: string;
    userId: string;
  } | null;
}

export interface OtpChallengeResponse {
  ok: boolean;
  requiresOtp: true;
  purpose: "register" | "login";
  challengeId: string;
  referenceId?: string;
  maskedEmail?: string;
  maskedPhone?: string;
  deliveryChannel?: "email" | "notification";
  expiresInSeconds?: number;
  adminControlled?: boolean;
  email: string;
  message: string;
  devOtp?: string;
}

export interface DirectLoginResponse {
  ok: boolean;
  requiresOtp: false;
  token: string;
  user: AeroUser;
  message: string;
}

export type LoginResponse = OtpChallengeResponse | DirectLoginResponse;

export interface AuthVerifyResponse {
  ok: boolean;
  token: string;
  user: AeroUser;
}

export interface ResendOtpResponse {
  ok: boolean;
  challengeId: string;
  referenceId?: string;
  maskedEmail?: string;
  maskedPhone?: string;
  deliveryChannel?: "email" | "notification";
  expiresInSeconds?: number;
  adminControlled?: boolean;
  message: string;
  devOtp?: string;
}

export type ServiceType =
  | "flight_checkin"
  | "gate_assistance"
  | "travel_permit"
  | "lounge_access"
  | "id_renewal"
  | "address_update"
  | "certificate_issue"
  | "support_ticket";

export type ServiceStatus = "pending" | "approved" | "completed" | "cancelled";

export interface ServiceRequestItem {
  id: string;
  serviceType: ServiceType;
  title: string;
  flightNumber: string;
  scheduledDate: string;
  notes: string;
  status: ServiceStatus;
  referenceCode: string;
  createdAt: string;
  updatedAt: string;
}

export interface PassSummary {
  passCode: string;
  holderName: string;
  role: string;
  isVerified: boolean;
  activeServicesCount: number;
  issuedAt: string;
  qrPayload?: string;
}

export interface PassVerificationResponse {
  ok: boolean;
  valid: boolean;
  pass?: PassSummary;
  message?: string;
}

export interface LocationItem {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  cityEn: string;
  cityAr: string;
  terminal: string;
  hours: string;
  services: string[];
}

export type DirectoryCategory = "family" | "worker";
export type DirectoryStatus = "active" | "pending" | "suspended";

export interface DirectoryRecordItem {
  id: string;
  category: DirectoryCategory;
  fullName: string;
  relationOrRole: string;
  documentRef: string;
  nationality: string;
  permitCode: string;
  status: DirectoryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOverviewStats {
  usersCount: number;
  activeUsersCount: number;
  suspendedUsersCount: number;
  servicesCount: number;
  pendingServicesCount: number;
  familyCount: number;
  workersCount: number;
  locationsCount: number;
}

export interface AdminServiceItem extends ServiceRequestItem {
  ownerName: string;
  ownerEmail: string;
}

export interface AdminDirectoryItem extends DirectoryRecordItem {
  ownerName: string;
  ownerEmail: string;
}

/**
 * Resolve API base URL for both web browsers and Capacitor native Android/iOS builds.
 * Native APK defaults to the production Vercel API unless overridden in Admin settings.
 */
export function getApiBaseUrl(): string {
  const custom = getCustomApiUrl();
  if (custom) return custom;

  const { isNative } = getRuntimePlatform();
  if (isNative) {
    const nativeConfigured = process.env.NEXT_PUBLIC_NATIVE_API_URL?.trim().replace(/\/+$/, "");
    return nativeConfigured || DEFAULT_NATIVE_API_URL;
  }

  const configured = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;

  if (
    typeof window !== "undefined" &&
    window.location.hostname &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1"
  ) {
    return "";
  }

  return "http://localhost:4000";
}

function parseJsonBody(body?: BodyInit | null): unknown {
  if (typeof body !== "string") return body;
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
}

function base64ToBlob(base64: string, contentType: string): Blob {
  const clean = base64.replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: contentType });
}

async function executeJsonRequest<T>(
  baseUrl: string,
  path: string,
  options: RequestInit,
  headers: Headers,
  isNative: boolean,
): Promise<T> {
  const url = `${baseUrl}${path}`;
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

  if (isNative && !isFormData) {
    const nativeHeaders: Record<string, string> = {};
    headers.forEach((value, key) => {
      nativeHeaders[key] = value;
    });
    const res = await CapacitorHttp.request({
      url,
      method: (options.method || "GET").toUpperCase(),
      headers: nativeHeaders,
      data: options.body !== undefined ? parseJsonBody(options.body) : undefined,
      connectTimeout: 15000,
      readTimeout: 25000,
    });
    const data =
      typeof res.data === "string"
        ? (() => {
            try {
              return JSON.parse(res.data);
            } catch {
              return {};
            }
          })()
        : res.data || {};
    if (res.status < 200 || res.status >= 300) {
      throw new ApiHttpError(
        res.status,
        (data as { message?: string })?.message || `API returned status ${res.status}`,
      );
    }
    return data as T;
  }

  const res = await fetch(url, {
    ...options,
    headers,
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiHttpError(res.status, data?.message || `API returned status ${res.status}`);
  }
  return data as T;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const { isNative } = getRuntimePlatform();
  const headers = new Headers(options.headers);
  if (
    !headers.has("Content-Type") &&
    options.body &&
    !(typeof FormData !== "undefined" && options.body instanceof FormData)
  ) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  try {
    return await executeJsonRequest<T>(baseUrl, path, options, headers, isNative);
  } catch (err) {
    if (err instanceof ApiHttpError) {
      throw err;
    }

    if (isNative && baseUrl !== DEFAULT_NATIVE_API_URL) {
      try {
        return await executeJsonRequest<T>(
          DEFAULT_NATIVE_API_URL,
          path,
          options,
          headers,
          true,
        );
      } catch (fallbackErr) {
        if (fallbackErr instanceof ApiHttpError) {
          throw fallbackErr;
        }
      }
    }

    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Unable to reach server (${baseUrl}). ${detail}`,
    );
  }
}

export async function fetchProtectedAsset(
  token: string,
  assetId: string,
  download = false
): Promise<Blob> {
  const query = download ? "?download=1" : "";
  const path = `/api/assets/${encodeURIComponent(assetId)}/content${query}`;
  const baseUrl = getApiBaseUrl();
  const { isNative } = getRuntimePlatform();

  if (isNative) {
    const res = await CapacitorHttp.request({
      url: `${baseUrl}${path}`,
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      responseType: "blob",
      connectTimeout: 15000,
      readTimeout: 25000,
    });
    if (res.status < 200 || res.status >= 300) {
      const parsed =
        typeof res.data === "string"
          ? (() => {
              try {
                return JSON.parse(res.data) as { message?: string };
              } catch {
                return {};
              }
            })()
          : (res.data as { message?: string });
      throw new Error(parsed?.message || `API returned status ${res.status}`);
    }
    const ctHeader =
      res.headers?.["Content-Type"] ||
      res.headers?.["content-type"] ||
      "application/octet-stream";
    if (typeof res.data === "string") {
      return base64ToBlob(res.data, ctHeader);
    }
  }

  const response = await fetch(`${baseUrl}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.message || `API returned status ${response.status}`);
  }
  return response.blob();
}

export async function downloadProtectedAsset(
  token: string,
  assetId: string,
  filename: string
): Promise<void> {
  const blob = await fetchProtectedAsset(token, assetId, true);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function fetchApiHealth(): Promise<ApiHealthResponse> {
  return apiRequest<ApiHealthResponse>("/api/health", { method: "GET" });
}

export function loginUser(payload: {
  identifier: string;
  password: string;
}): Promise<LoginResponse> {
  return apiRequest<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function verifyOtp(payload: {
  challengeId: string;
  otp: string;
}): Promise<AuthVerifyResponse> {
  return apiRequest<AuthVerifyResponse>("/api/auth/verify-otp", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function resendOtp(challengeId: string): Promise<ResendOtpResponse> {
  return apiRequest<ResendOtpResponse>("/api/auth/resend-otp", {
    method: "POST",
    body: JSON.stringify({ challengeId }),
  });
}

export function fetchCurrentUser(token: string): Promise<{ ok: boolean; user: AeroUser }> {
  return apiRequest<{ ok: boolean; user: AeroUser }>("/api/auth/me", { method: "GET" }, token);
}

export function updateOwnProfile(
  token: string,
  fullName: string
): Promise<{ ok: boolean; user: AeroUser }> {
  return apiRequest<{ ok: boolean; user: AeroUser }>(
    "/api/auth/me",
    { method: "PATCH", body: JSON.stringify({ fullName }) },
    token
  );
}

export function fetchMyAssets(token: string): Promise<{ ok: boolean; items: UserAssetItem[] }> {
  return apiRequest<{ ok: boolean; items: UserAssetItem[] }>(
    "/api/assets/me",
    { method: "GET" },
    token
  );
}

export function updateBiometricPreference(
  token: string,
  enabled: boolean
): Promise<{ ok: boolean; user: AeroUser }> {
  return apiRequest<{ ok: boolean; user: AeroUser }>(
    "/api/auth/biometric",
    {
      method: "PATCH",
      body: JSON.stringify({ enabled }),
    },
    token
  );
}

export function fetchMyServices(
  token: string
): Promise<{ ok: boolean; items: ServiceRequestItem[] }> {
  return apiRequest<{ ok: boolean; items: ServiceRequestItem[] }>(
    "/api/services",
    { method: "GET" },
    token
  );
}

export function createServiceRequest(
  token: string,
  payload: {
    serviceType: ServiceType;
    title: string;
    flightNumber?: string;
    scheduledDate?: string;
    notes?: string;
  }
): Promise<{ ok: boolean; item: ServiceRequestItem }> {
  return apiRequest<{ ok: boolean; item: ServiceRequestItem }>(
    "/api/services",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token
  );
}

export function updateServiceRequest(
  token: string,
  id: string,
  payload: { status?: ServiceStatus; notes?: string; flightNumber?: string }
): Promise<{ ok: boolean; item: ServiceRequestItem }> {
  return apiRequest<{ ok: boolean; item: ServiceRequestItem }>(
    `/api/services/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    token
  );
}

export function deleteServiceRequest(
  token: string,
  id: string
): Promise<{ ok: boolean; deletedId: string }> {
  return apiRequest<{ ok: boolean; deletedId: string }>(
    `/api/services/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    token
  );
}

export function fetchMyPass(token: string): Promise<{ ok: boolean; pass: PassSummary }> {
  return apiRequest<{ ok: boolean; pass: PassSummary }>("/api/pass/me", { method: "GET" }, token);
}

export function verifyPassCode(code: string): Promise<PassVerificationResponse> {
  return apiRequest<PassVerificationResponse>(
    `/api/pass/verify?code=${encodeURIComponent(code.trim().toUpperCase())}`,
    { method: "GET" }
  );
}

export function fetchLocations(query = ""): Promise<{ ok: boolean; items: LocationItem[] }> {
  const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
  return apiRequest<{ ok: boolean; items: LocationItem[] }>(`/api/locations${qs}`, {
    method: "GET",
  });
}

export function fetchAdminOverview(
  token: string
): Promise<{ ok: boolean; stats: AdminOverviewStats }> {
  return apiRequest<{ ok: boolean; stats: AdminOverviewStats }>(
    "/api/admin/overview",
    { method: "GET" },
    token
  );
}

export function fetchAdminUsers(token: string): Promise<{ ok: boolean; users: AeroUser[] }> {
  return apiRequest<{ ok: boolean; users: AeroUser[] }>(
    "/api/admin/users",
    { method: "GET" },
    token
  );
}

export function fetchAdminAssets(token: string): Promise<{ ok: boolean; items: AdminAssetItem[] }> {
  return apiRequest<{ ok: boolean; items: AdminAssetItem[] }>(
    "/api/admin/assets",
    { method: "GET" },
    token
  );
}

export function adminUploadAsset(
  token: string,
  userId: string,
  kind: UserAssetKind,
  file: File
): Promise<{ ok: boolean; asset: UserAssetItem }> {
  const form = new FormData();
  form.append("file", file);
  return apiRequest<{ ok: boolean; asset: UserAssetItem }>(
    `/api/admin/users/${encodeURIComponent(userId)}/assets/${encodeURIComponent(kind)}`,
    { method: "PUT", body: form },
    token
  );
}

export function adminDeleteAsset(
  token: string,
  assetId: string
): Promise<{ ok: boolean; deletedId: string }> {
  return apiRequest<{ ok: boolean; deletedId: string }>(
    `/api/admin/assets/${encodeURIComponent(assetId)}`,
    { method: "DELETE" },
    token
  );
}

export function fetchGlobalQrAsset(
  token: string
): Promise<{ ok: boolean; asset: GlobalAssetItem | null }> {
  return apiRequest<{ ok: boolean; asset: GlobalAssetItem | null }>(
    "/api/assets/global/default-qr",
    { method: "GET" },
    token
  );
}

export async function fetchGlobalQrBlob(
  token: string,
  download = false
): Promise<Blob> {
  const query = download ? "?download=1" : "";
  const path = `/api/assets/global/default-qr/content${query}`;
  const baseUrl = getApiBaseUrl();
  const { isNative } = getRuntimePlatform();

  if (isNative) {
    const res = await CapacitorHttp.request({
      url: `${baseUrl}${path}`,
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      responseType: "blob",
      connectTimeout: 15000,
      readTimeout: 25000,
    });
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`API returned status ${res.status}`);
    }
    const ctHeader =
      res.headers?.["Content-Type"] ||
      res.headers?.["content-type"] ||
      "application/octet-stream";
    if (typeof res.data === "string") {
      return base64ToBlob(res.data, ctHeader);
    }
  }

  const response = await fetch(`${baseUrl}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.message || `API returned status ${response.status}`);
  }
  return response.blob();
}

export function adminUploadGlobalQr(
  token: string,
  file: File
): Promise<{ ok: boolean; asset: GlobalAssetItem }> {
  const form = new FormData();
  form.append("file", file);
  return apiRequest<{ ok: boolean; asset: GlobalAssetItem }>(
    "/api/admin/global/default-qr",
    { method: "PUT", body: form },
    token
  );
}

export function adminDeleteGlobalQr(
  token: string
): Promise<{ ok: boolean; deletedKey: string }> {
  return apiRequest<{ ok: boolean; deletedKey: string }>(
    "/api/admin/global/default-qr",
    { method: "DELETE" },
    token
  );
}

export function adminCreateUser(
  token: string,
  payload: {
    userId: string;
    fullName: string;
    email?: string;
    password: string;
    role: "traveler" | "crew" | "admin";
    phoneNumber?: string;
    adminOtpCode?: string;
  }
): Promise<{ ok: boolean; user: AeroUser }> {
  return apiRequest<{ ok: boolean; user: AeroUser }>(
    "/api/admin/users",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token
  );
}

export function adminUpdateUser(
  token: string,
  id: string,
  payload: {
    userId?: string;
    fullName?: string;
    email?: string;
    role?: "traveler" | "crew" | "admin";
    isSuspended?: boolean;
    isVerified?: boolean;
    newPassword?: string;
    phoneNumber?: string;
    adminOtpCode?: string;
    details?: UserProfileDetails;
  }
): Promise<{ ok: boolean; user: AeroUser }> {
  return apiRequest<{ ok: boolean; user: AeroUser }>(
    `/api/admin/users/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    token
  );
}

export function adminSetUserOtp(
  token: string,
  id: string,
  payload: { otpCode?: string; generate?: boolean; clear?: boolean }
): Promise<{ ok: boolean; user: AeroUser }> {
  return apiRequest<{ ok: boolean; user: AeroUser }>(
    `/api/admin/users/${encodeURIComponent(id)}/otp`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token
  );
}

export function adminDeleteUser(
  token: string,
  id: string
): Promise<{ ok: boolean; deletedId: string }> {
  return apiRequest<{ ok: boolean; deletedId: string }>(
    `/api/admin/users/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    token
  );
}

export function fetchAdminServices(
  token: string
): Promise<{ ok: boolean; items: AdminServiceItem[] }> {
  return apiRequest<{ ok: boolean; items: AdminServiceItem[] }>(
    "/api/admin/services",
    { method: "GET" },
    token
  );
}

export function adminUpdateServiceStatus(
  token: string,
  id: string,
  status: ServiceStatus
): Promise<{ ok: boolean; item: { id: string; status: ServiceStatus } }> {
  return apiRequest<{ ok: boolean; item: { id: string; status: ServiceStatus } }>(
    `/api/admin/services/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
    token
  );
}

export function fetchAdminDirectory(
  token: string
): Promise<{ ok: boolean; items: AdminDirectoryItem[] }> {
  return apiRequest<{ ok: boolean; items: AdminDirectoryItem[] }>(
    "/api/admin/directory",
    { method: "GET" },
    token
  );
}

export function adminUpdateDirectoryStatus(
  token: string,
  id: string,
  status: DirectoryStatus
): Promise<{ ok: boolean; item: { id: string; status: DirectoryStatus } }> {
  return apiRequest<{ ok: boolean; item: { id: string; status: DirectoryStatus } }>(
    `/api/admin/directory/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
    token
  );
}

export function adminCreateLocation(
  token: string,
  payload: {
    code: string;
    nameEn: string;
    nameAr?: string;
    cityEn: string;
    cityAr?: string;
    terminal: string;
    hours: string;
  }
): Promise<{ ok: boolean; item: LocationItem }> {
  return apiRequest<{ ok: boolean; item: LocationItem }>(
    "/api/admin/locations",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token
  );
}

export function adminDeleteLocation(
  token: string,
  id: string
): Promise<{ ok: boolean; deletedId: string }> {
  return apiRequest<{ ok: boolean; deletedId: string }>(
    `/api/admin/locations/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    token
  );
}

export function fetchDirectoryRecords(
  token: string,
  category: DirectoryCategory
): Promise<{ ok: boolean; items: DirectoryRecordItem[] }> {
  return apiRequest<{ ok: boolean; items: DirectoryRecordItem[] }>(
    `/api/directory?category=${encodeURIComponent(category)}`,
    { method: "GET" },
    token
  );
}

export function createDirectoryRecord(
  token: string,
  payload: {
    category: DirectoryCategory;
    fullName: string;
    relationOrRole: string;
    documentRef?: string;
    nationality?: string;
  }
): Promise<{ ok: boolean; item: DirectoryRecordItem }> {
  return apiRequest<{ ok: boolean; item: DirectoryRecordItem }>(
    "/api/directory",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token
  );
}

export function updateDirectoryStatus(
  token: string,
  id: string,
  status: DirectoryStatus
): Promise<{ ok: boolean; item: DirectoryRecordItem }> {
  return apiRequest<{ ok: boolean; item: DirectoryRecordItem }>(
    `/api/directory/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
    token
  );
}

export function deleteDirectoryRecord(
  token: string,
  id: string
): Promise<{ ok: boolean; deletedId: string }> {
  return apiRequest<{ ok: boolean; deletedId: string }>(
    `/api/directory/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    token
  );
}
