"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Ban,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileImage,
  ImagePlus,
  Loader2,
  Lock,
  MapPin,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Server,
  Shield,
  Trash2,
  UserPlus,
  UserRound,
  Users,
  XCircle,
} from "lucide-react";
import { WorkersIcon } from "@/components/WorkersIcon";
import {
  adminDeleteAsset,
  adminDeleteGlobalQr,
  adminCreateLocation,
  adminCreateUser,
  adminDeleteLocation,
  adminDeleteUser,
  adminUpdateDirectoryStatus,
  adminUpdateServiceStatus,
  adminUpdateUser,
  adminSetUserOtp,
  adminUploadAsset,
  adminUploadGlobalQr,
  downloadProtectedAsset,
  fetchAdminAssets,
  fetchAdminDirectory,
  fetchAdminOverview,
  fetchAdminServices,
  fetchAdminUsers,
  fetchApiHealth,
  fetchGlobalQrAsset,
  fetchLocations,
  type AdminDirectoryItem,
  type AdminAssetItem,
  type AdminOverviewStats,
  type AdminServiceItem,
  type AeroUser,
  type DirectoryStatus,
  type GlobalAssetItem,
  type LocationItem,
  type ServiceStatus,
  type UserAssetKind,
  type UserProfileDetails,
} from "@/lib/api";
import {
  getAuthToken,
  getCustomApiUrl,
  getStoredUser,
  setCustomApiUrl,
} from "@/lib/storage";
import { useLang } from "@/components/LanguageContext";
import { ProtectedAssetImage } from "@/components/ProtectedAssetImage";
import { QrPreview } from "@/components/QrPreview";

type AdminTab = "users" | "services" | "directory" | "desks" | "assets";

export default function AdminControlPanelPage() {
  const { t, lang } = useLang();
  const [me, setMe] = useState<AeroUser | null>(null);
  const [tab, setTab] = useState<AdminTab>("users");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [users, setUsers] = useState<AeroUser[]>([]);
  const [services, setServices] = useState<AdminServiceItem[]>([]);
  const [records, setRecords] = useState<AdminDirectoryItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [assets, setAssets] = useState<AdminAssetItem[]>([]);
  const [globalQr, setGlobalQr] = useState<GlobalAssetItem | null>(null);
  const [globalQrBusy, setGlobalQrBusy] = useState(false);
  const [assetTargetUserId, setAssetTargetUserId] = useState("");
  const [assetTargetKind, setAssetTargetKind] = useState<UserAssetKind>("id-card");
  const [assetFilterUserId, setAssetFilterUserId] = useState("all");
  const [assetBusy, setAssetBusy] = useState<string | null>(null);

  // Create User form state
  const [userId, setUserId] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [createPhoneNumber, setCreatePhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [createOtpCode, setCreateOtpCode] = useState("");
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [role, setRole] = useState<"traveler" | "crew" | "admin">("traveler");
  const [creatingUser, setCreatingUser] = useState(false);
  const [otpDrafts, setOtpDrafts] = useState<Record<string, string>>({});
  const [otpBusyId, setOtpBusyId] = useState<string | null>(null);
  const [copiedOtpId, setCopiedOtpId] = useState<string | null>(null);
  const [editingCredentialsFor, setEditingCredentialsFor] = useState<string | null>(null);
  const [editedUserId, setEditedUserId] = useState("");
  const [editedFullName, setEditedFullName] = useState("");
  const [editedEmail, setEditedEmail] = useState("");
  const [editedPhoneNumber, setEditedPhoneNumber] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [editedDetails, setEditedDetails] = useState<UserProfileDetails>({});
  const [savingCredentials, setSavingCredentials] = useState(false);

  const generateQuickUserId = () => {
    const suffix = Math.floor(10000000 + Math.random() * 90000000);
    setUserId(`26${suffix}`);
  };

  const generateQuickPassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    let generated = "Ab#";
    for (let i = 0; i < 7; i++) {
      generated += chars[Math.floor(Math.random() * chars.length)];
    }
    setPassword(generated);
    setShowCreatePassword(true);
  };

  const generateQuickOtp = () => {
    setCreateOtpCode(String(Math.floor(100000 + Math.random() * 900000)));
  };

  // Add Desk form state
  const [deskCode, setDeskCode] = useState("");
  const [deskNameEn, setDeskNameEn] = useState("");
  const [deskCityEn, setDeskCityEn] = useState("");
  const [deskTerminal, setDeskTerminal] = useState("");
  const [deskHours, setDeskHours] = useState("24/7");
  const [creatingDesk, setCreatingDesk] = useState(false);

  // Admin-only Server Connection configuration
  const [serverOpen, setServerOpen] = useState(false);
  const [customApiInput, setCustomApiInput] = useState("");
  const [serverStatus, setServerStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [testingServer, setTestingServer] = useState(false);

  const loadAll = useCallback(async () => {
    const token = getAuthToken();
    const stored = getStoredUser();
    setMe(stored);
    if (!token || stored?.role !== "admin") {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [ovRes, usersRes, srvRes, dirRes, locRes, assetsRes, globalQrRes] = await Promise.all([
        fetchAdminOverview(token),
        fetchAdminUsers(token),
        fetchAdminServices(token),
        fetchAdminDirectory(token),
        fetchLocations(""),
        fetchAdminAssets(token),
        fetchGlobalQrAsset(token).catch(() => ({ ok: false, asset: null })),
      ]);
      setStats(ovRes.stats);
      setUsers(usersRes.users);
      setServices(srvRes.items);
      setRecords(dirRes.items);
      setLocations(locRes.items);
      setAssets(assetsRes.items);
      setGlobalQr(globalQrRes.asset);
      setAssetTargetUserId((current) => current || usersRes.users[0]?.id || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load admin console.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setCustomApiInput(getCustomApiUrl() || "");
    void loadAll();
  }, [loadAll]);

  const handleSaveServerUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomApiUrl(customApiInput);
    setTestingServer(true);
    setServerStatus(null);
    try {
      const health = await fetchApiHealth();
      setServerStatus({
        ok: true,
        text: `Connected (${health.database.status})`,
      });
    } catch (err) {
      setServerStatus({
        ok: false,
        text: err instanceof Error ? err.message : "Unable to reach server.",
      });
    } finally {
      setTestingServer(false);
    }
  };

  const handleResetServerUrl = () => {
    setCustomApiInput("");
    setCustomApiUrl("");
    setServerStatus({ ok: true, text: "Reset to default server URL." });
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAuthToken();
    if (!token) return;
    setCreatingUser(true);
    setError(null);
    setNotice(null);
    try {
      const res = await adminCreateUser(token, {
        userId,
        fullName: fullName.trim() || userId.trim(),
        email: email.trim() || undefined,
        password,
        role,
        ...(createPhoneNumber.trim() ? { phoneNumber: createPhoneNumber.trim() } : {}),
        ...(createOtpCode.trim() ? { adminOtpCode: createOtpCode.trim() } : {}),
      });
      setUsers((prev) => [res.user, ...prev]);
      setStats((s) => (s ? { ...s, usersCount: s.usersCount + 1 } : s));
      setNotice(`${t.admin.createdBanner} ${res.user.userId}`);
      setUserId("");
      setFullName("");
      setEmail("");
      setCreatePhoneNumber("");
      setPassword("");
      setCreateOtpCode("");
      setRole("traveler");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create user.");
    } finally {
      setCreatingUser(false);
    }
  };

  const startCredentialEdit = (target: AeroUser) => {
    setEditingCredentialsFor(target.id);
    setEditedUserId(target.userId || target.passCode);
    setEditedFullName(target.fullName);
    setEditedEmail(target.email);
    setEditedPhoneNumber(target.phoneNumber || "");
    setNewPassword("");
    setShowEditPassword(false);
    setEditedDetails(target.details || {});
    setError(null);
    setNotice(null);
  };

  const handleSaveCredentials = async (
    e: React.FormEvent,
    target: AeroUser
  ) => {
    e.preventDefault();
    const token = getAuthToken();
    if (!token) return;
    setSavingCredentials(true);
    setError(null);
    setNotice(null);
    try {
      const res = await adminUpdateUser(token, target.id, {
        userId: editedUserId,
        fullName: editedFullName,
        phoneNumber: editedPhoneNumber.trim(),
        ...(editedEmail.trim() ? { email: editedEmail.trim() } : {}),
        ...(newPassword.length > 0 ? { newPassword } : {}),
        details: editedDetails,
      });
      setUsers((prev) => prev.map((user) => (user.id === target.id ? res.user : user)));
      setEditingCredentialsFor(null);
      setNewPassword("");
      setNotice(t.admin.credentialsUpdated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update account access.");
    } finally {
      setSavingCredentials(false);
    }
  };

  const handleToggleSuspendUser = async (target: AeroUser) => {
    const token = getAuthToken();
    if (!token) return;
    setError(null);
    try {
      const res = await adminUpdateUser(token, target.id, {
        isSuspended: !target.isSuspended,
      });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? res.user : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update user.");
    }
  };

  const handleRoleChange = async (target: AeroUser, nextRole: "traveler" | "crew" | "admin") => {
    const token = getAuthToken();
    if (!token) return;
    setError(null);
    try {
      const res = await adminUpdateUser(token, target.id, { role: nextRole });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? res.user : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update role.");
    }
  };

  const handleSetOtpForUser = async (
    target: AeroUser,
    payload: { otpCode?: string; generate?: boolean; clear?: boolean }
  ) => {
    const token = getAuthToken();
    if (!token) return;
    setOtpBusyId(target.id);
    setError(null);
    setNotice(null);
    try {
      const res = await adminSetUserOtp(token, target.id, payload);
      setUsers((prev) => prev.map((u) => (u.id === target.id ? res.user : u)));
      setOtpDrafts((prev) => ({
        ...prev,
        [target.id]: res.user.adminOtpCode || "",
      }));
      setNotice(
        res.user.adminOtpCode
          ? `OTP ${res.user.adminOtpCode} set for ${res.user.userId || res.user.fullName}.`
          : `Fixed OTP cleared for ${res.user.userId || res.user.fullName}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update OTP code.");
    } finally {
      setOtpBusyId(null);
    }
  };

  const handleCopyOtp = async (userRowId: string, code: string) => {
    if (!code) return;
    await navigator.clipboard.writeText(code);
    setCopiedOtpId(userRowId);
    setTimeout(() => setCopiedOtpId(null), 1500);
  };

  const handleDeleteUser = async (targetId: string) => {
    const token = getAuthToken();
    if (!token) return;
    setError(null);
    try {
      await adminDeleteUser(token, targetId);
      setUsers((prev) => prev.filter((u) => u.id !== targetId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete user.");
    }
  };

  const handleServiceStatus = async (id: string, status: ServiceStatus) => {
    const token = getAuthToken();
    if (!token) return;
    setError(null);
    try {
      await adminUpdateServiceStatus(token, id, status);
      setServices((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update service.");
    }
  };

  const handleDirectoryStatus = async (id: string, status: DirectoryStatus) => {
    const token = getAuthToken();
    if (!token) return;
    setError(null);
    try {
      await adminUpdateDirectoryStatus(token, id, status);
      setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update record.");
    }
  };

  const handleAddDesk = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAuthToken();
    if (!token) return;
    setCreatingDesk(true);
    setError(null);
    try {
      const res = await adminCreateLocation(token, {
        code: deskCode,
        nameEn: deskNameEn,
        cityEn: deskCityEn,
        terminal: deskTerminal,
        hours: deskHours,
      });
      setLocations((prev) => [...prev, res.item]);
      setDeskCode("");
      setDeskNameEn("");
      setDeskCityEn("");
      setDeskTerminal("");
      setDeskHours("24/7");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add service desk.");
    } finally {
      setCreatingDesk(false);
    }
  };

  const handleDeleteDesk = async (id: string) => {
    const token = getAuthToken();
    if (!token) return;
    setError(null);
    try {
      await adminDeleteLocation(token, id);
      setLocations((prev) => prev.filter((l) => l.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete service desk.");
    }
  };

  const handleGlobalQrUpload = async (file: File) => {
    const token = getAuthToken();
    if (!token) return;
    setGlobalQrBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await adminUploadGlobalQr(token, file);
      setGlobalQr(response.asset);
      setNotice("Default QR code uploaded. All users will now see this QR code.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload default QR code.");
    } finally {
      setGlobalQrBusy(false);
    }
  };

  const handleGlobalQrDelete = async () => {
    const token = getAuthToken();
    if (!token || !window.confirm("Remove the default QR code for all users?")) return;
    setGlobalQrBusy(true);
    setError(null);
    setNotice(null);
    try {
      await adminDeleteGlobalQr(token);
      setGlobalQr(null);
      setNotice("Default QR code removed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove default QR code.");
    } finally {
      setGlobalQrBusy(false);
    }
  };

  const handleAdminAssetUpload = async (
    targetUserId: string,
    kind: UserAssetKind,
    file: File
  ) => {
    const token = getAuthToken();
    const target = users.find((user) => user.id === targetUserId);
    if (!token || !target) return;
    const busyKey = `${targetUserId}:${kind}`;
    setAssetBusy(busyKey);
    setError(null);
    setNotice(null);
    try {
      const response = await adminUploadAsset(token, targetUserId, kind, file);
      const item: AdminAssetItem = {
        ...response.asset,
        owner: {
          id: target.id,
          fullName: target.fullName,
          email: target.email,
          userId: target.userId || target.passCode,
        },
      };
      setAssets((current) => [
        item,
        ...current.filter(
          (asset) => asset.id !== item.id && !(asset.owner?.id === targetUserId && asset.kind === kind)
        ),
      ]);
      setNotice(t.admin.assetSaved);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload user image.");
    } finally {
      setAssetBusy(null);
    }
  };

  const handleAdminAssetDelete = async (asset: AdminAssetItem) => {
    const token = getAuthToken();
    if (!token || !window.confirm(t.profile.confirmDelete)) return;
    setAssetBusy(`delete:${asset.id}`);
    setError(null);
    setNotice(null);
    try {
      await adminDeleteAsset(token, asset.id);
      setAssets((current) => current.filter((item) => item.id !== asset.id));
      setNotice(t.admin.assetDeleted);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete user image.");
    } finally {
      setAssetBusy(null);
    }
  };

  const handleAdminAssetDownload = async (asset: AdminAssetItem) => {
    const token = getAuthToken();
    if (!token) return;
    setAssetBusy(`download:${asset.id}`);
    setError(null);
    try {
      await downloadProtectedAsset(token, asset.id, asset.originalName);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to download user image.");
    } finally {
      setAssetBusy(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#0B6E4F] dark:text-[#7DD3AC]" />
      </div>
    );
  }

  if (!me || me.role !== "admin") {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-white/10 dark:bg-[#242827]">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-bold">{t.admin.restrictedTitle}</h1>
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {t.admin.restrictedDesc}
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0B6E4F] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#09593F]"
        >
          {t.dashboard.goToSignIn}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="aero-pattern rounded-3xl bg-[#0B6E4F] p-6 text-white shadow-md dark:bg-[#09593F]">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <Shield className="h-6 w-6 text-[#7DD3AC]" />
          </div>
          <div>
            <h1 className="text-xl font-bold">{t.admin.title}</h1>
            <p className="mt-0.5 text-xs text-emerald-100">{t.admin.subtitle}</p>
          </div>
        </div>

        {stats && (
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl bg-white/10 p-3">
              <div className="text-lg font-bold">{stats.usersCount}</div>
              <div className="text-[11px] text-emerald-100">{t.admin.statUsers}</div>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <div className="text-lg font-bold">{stats.pendingServicesCount}</div>
              <div className="text-[11px] text-emerald-100">{t.admin.statPending}</div>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <div className="text-lg font-bold">{stats.familyCount}</div>
              <div className="text-[11px] text-emerald-100">{t.admin.statFamily}</div>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <div className="text-lg font-bold">{stats.workersCount}</div>
              <div className="text-[11px] text-emerald-100">{t.admin.statWorkers}</div>
            </div>
          </div>
        )}
      </div>

      {/* Section tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "users", label: t.admin.tabUsers, icon: Users },
            { id: "services", label: t.admin.tabServices, icon: ClipboardList },
            { id: "directory", label: t.admin.tabDirectory, icon: WorkersIcon },
            { id: "desks", label: t.admin.tabDesks, icon: MapPin },
            { id: "assets", label: t.admin.tabAssets, icon: FileImage },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-[#0B6E4F] text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-[#242827] dark:text-slate-300"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      {tab === "users" && (
        <div className="grid gap-6 lg:grid-cols-5">
          <form
            onSubmit={handleCreateUser}
            className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-2 dark:border-white/10 dark:bg-[#313235]"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <UserPlus className="h-4 w-4 text-[#00653B] dark:text-[#B3E2CA]" />
                {t.admin.createUserTitle}
              </h2>
              <span className="rounded-full bg-[#00653B]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#00653B] dark:bg-[#B3E2CA]/15 dark:text-[#B3E2CA]">
                Admin Only
              </span>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.admin.userIdLabel} *
                </label>
                <button
                  type="button"
                  onClick={generateQuickUserId}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00653B] hover:underline dark:text-[#B3E2CA]"
                >
                  <RefreshCw className="h-3 w-3" /> Auto ID
                </button>
              </div>
              <input
                type="text"
                dir="ltr"
                autoComplete="off"
                required
                minLength={3}
                maxLength={32}
                pattern="[A-Za-z0-9][A-Za-z0-9._\-]{2,31}"
                value={userId}
                onChange={(e) => setUserId(e.target.value.replace(/\s+/g, ""))}
                placeholder={t.admin.userIdPlaceholder}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#00653B] dark:border-white/10 dark:bg-[#191919]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.admin.fullNameOptionalLabel}
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. MD SAJIB MIEA"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#00653B] dark:border-white/10 dark:bg-[#191919]"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.admin.passwordLabel} *
                </label>
                <button
                  type="button"
                  onClick={generateQuickPassword}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00653B] hover:underline dark:text-[#B3E2CA]"
                >
                  <RefreshCw className="h-3 w-3" /> Generate
                </button>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus-within:border-[#00653B] dark:border-white/10 dark:bg-[#191919] dark:focus-within:border-[#7DD3AC]">
                <input
                  type={showCreatePassword ? "text" : "password"}
                  dir="ltr"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowCreatePassword((v) => !v)}
                  aria-label={showCreatePassword ? "Hide password" : "Show password"}
                  className="shrink-0 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  {showCreatePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.admin.roleLabel}
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as "traveler" | "crew" | "admin")}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#00653B] dark:border-white/10 dark:bg-[#191919]"
                >
                  <option value="traveler">{t.admin.roleMember}</option>
                  <option value="crew">{t.admin.roleStaff}</option>
                  <option value="admin">{t.admin.roleAdmin}</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.admin.emailOptionalLabel}
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Optional for OTP"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#00653B] dark:border-white/10 dark:bg-[#191919]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                OTP Phone Number (Optional)
              </label>
              <input
                type="tel"
                dir="ltr"
                value={createPhoneNumber}
                onChange={(e) => setCreatePhoneNumber(e.target.value)}
                placeholder="e.g. +966 54 123 4892"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#00653B] dark:border-white/10 dark:bg-[#191919]"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Login OTP Code (Optional 6 digits)
                </label>
                <button
                  type="button"
                  onClick={generateQuickOtp}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00653B] hover:underline dark:text-[#B3E2CA]"
                >
                  <RefreshCw className="h-3 w-3" /> Generate OTP
                </button>
              </div>
              <input
                type="text"
                dir="ltr"
                inputMode="numeric"
                maxLength={6}
                pattern="\d{6}"
                value={createOtpCode}
                onChange={(e) => setCreateOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="e.g. 482910 (or leave blank for live generated OTP)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-sm tracking-widest outline-none focus:border-[#00653B] placeholder:tracking-normal dark:border-white/10 dark:bg-[#191919]"
              />
            </div>

            <p className="rounded-xl bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-500 dark:bg-[#191919] dark:text-slate-400">
              {t.admin.passwordOnlyNote}
            </p>

            <button
              type="submit"
              disabled={creatingUser}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00653B] py-3 text-sm font-semibold text-white hover:bg-[#005230] disabled:opacity-60 dark:bg-[#B3E2CA] dark:text-[#003820]"
            >
              {creatingUser ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {creatingUser ? t.admin.creating : t.admin.createUserBtn}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-3">
            <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5 shadow-xs dark:border-white/10 dark:bg-[#242827]">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                User Accounts &amp; Admin OTP Control
              </span>
              <button
                type="button"
                onClick={() => void loadAll()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#00653B]/10 px-3 py-1.5 text-[11px] font-semibold text-[#00653B] hover:bg-[#00653B]/20 dark:bg-[#B3E2CA]/15 dark:text-[#B3E2CA]"
              >
                <RefreshCw className="h-3 w-3" /> Refresh Live OTPs
              </button>
            </div>
            {users.map((u) => {
              const displayedOtp = u.activeOtp?.code || u.adminOtpCode || "";
              const draftOtp = otpDrafts[u.id] ?? (u.adminOtpCode || "");
              return (
              <div
                key={u.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#242827]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold">{u.fullName}</h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          u.isSuspended
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300"
                            : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                        }`}
                      >
                        {u.isSuspended ? t.admin.suspendedBadge : t.admin.activeBadge}
                      </span>
                    </div>
                    <p dir="ltr" className="text-xs text-slate-500 dark:text-slate-400">
                      {u.email || t.admin.noEmail}
                      {u.phoneNumber ? ` • ${u.phoneNumber}` : ""}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-medium text-slate-500">
                        {t.admin.userIdLabel}:
                      </span>
                      <span
                        dir="ltr"
                        className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#0B6E4F] dark:bg-emerald-950/50 dark:text-[#7DD3AC]"
                      >
                        {u.userId || u.passCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => void navigator.clipboard.writeText(u.userId || u.passCode)}
                        aria-label={`${t.admin.userIdLabel}: ${u.userId || u.passCode}`}
                        className="text-slate-400 hover:text-[#0B6E4F] dark:hover:text-[#7DD3AC]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                      <span>{t.admin.passCodeLabel}:</span>
                      <span
                        dir="ltr"
                        className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-[#171A19] dark:text-slate-300"
                      >
                        {u.passCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => void navigator.clipboard.writeText(u.passCode)}
                        aria-label={`${t.admin.passCodeLabel}: ${u.passCode}`}
                        className="text-slate-400 hover:text-[#0B6E4F] dark:hover:text-[#7DD3AC]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <select
                    value={u.role}
                    disabled={u.id === me.id}
                    onChange={(e) =>
                      void handleRoleChange(u, e.target.value as "traveler" | "crew" | "admin")
                    }
                    className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium outline-none disabled:opacity-60 dark:border-white/10 dark:bg-[#171A19]"
                  >
                    <option value="traveler">{t.admin.roleMember}</option>
                    <option value="crew">{t.admin.roleStaff}</option>
                    <option value="admin">{t.admin.roleAdmin}</option>
                  </select>
                </div>

                {u.role !== "admin" && (
                  <div className="mt-3 rounded-xl border border-[#00653B]/20 bg-[#F4F8F6] p-3 dark:border-[#B3E2CA]/15 dark:bg-[#1A1D1C]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          OTP Access:
                        </span>
                        {displayedOtp ? (
                          <span
                            dir="ltr"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#00653B] px-2.5 py-0.5 font-mono text-xs font-bold tracking-widest text-white dark:bg-[#B3E2CA] dark:text-[#003820]"
                          >
                            {displayedOtp}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            Not requested yet
                          </span>
                        )}
                        {u.activeOtp?.code && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                            Live Login OTP
                          </span>
                        )}
                        {u.adminOtpCode && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                            Fixed by Admin
                          </span>
                        )}
                      </div>
                      {displayedOtp && (
                        <button
                          type="button"
                          onClick={() => void handleCopyOtp(u.id, displayedOtp)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#242827] dark:text-slate-200"
                        >
                          <Copy className="h-3 w-3" />
                          {copiedOtpId === u.id ? "Copied" : "Copy OTP"}
                        </button>
                      )}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        dir="ltr"
                        inputMode="numeric"
                        maxLength={6}
                        value={draftOtp}
                        onChange={(e) =>
                          setOtpDrafts((prev) => ({
                            ...prev,
                            [u.id]: e.target.value.replace(/\D/g, "").slice(0, 6),
                          }))
                        }
                        placeholder="6-digit OTP"
                        className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tracking-widest outline-none focus:border-[#00653B] dark:border-white/10 dark:bg-[#242827]"
                      />
                      <button
                        type="button"
                        disabled={otpBusyId === u.id || draftOtp.length !== 6}
                        onClick={() => void handleSetOtpForUser(u, { otpCode: draftOtp })}
                        className="rounded-lg bg-[#00653B] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#005230] disabled:opacity-50 dark:bg-[#B3E2CA] dark:text-[#003820]"
                      >
                        Set OTP
                      </button>
                      <button
                        type="button"
                        disabled={otpBusyId === u.id}
                        onClick={() => void handleSetOtpForUser(u, { generate: true })}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-200/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 hover:bg-slate-300 disabled:opacity-50 dark:bg-white/10 dark:text-slate-100"
                      >
                        <RefreshCw className="h-3 w-3" /> Random
                      </button>
                      {u.adminOtpCode && (
                        <button
                          type="button"
                          disabled={otpBusyId === u.id}
                          onClick={() => void handleSetOtpForUser(u, { clear: true })}
                          className="rounded-lg px-2 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:text-rose-300 dark:hover:bg-rose-950/40"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {u.id !== me.id && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-2.5 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => startCredentialEdit(u)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200"
                    >
                      <Lock className="h-3 w-3" /> {t.admin.editCredentials}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleToggleSuspendUser(u)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                        u.isSuspended
                          ? "bg-emerald-50 text-[#0B6E4F] dark:bg-emerald-950/60 dark:text-[#7DD3AC]"
                          : "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                      }`}
                    >
                      {u.isSuspended ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Ban className="h-3 w-3" />
                      )}
                      {u.isSuspended ? t.admin.activateBtn : t.admin.suspendBtn}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDeleteUser(u.id)}
                      className="ms-auto inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" /> {t.admin.deleteBtn}
                    </button>
                  </div>
                )}

                {editingCredentialsFor === u.id && (
                  <form
                    onSubmit={(e) => void handleSaveCredentials(e, u)}
                    className="mt-3 grid gap-3 rounded-xl bg-slate-50 p-3 dark:bg-[#171A19]"
                  >
                    <label className="space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                      <span>{t.admin.fullNameLabel}</span>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={editedFullName}
                        onChange={(e) => setEditedFullName(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-[#242827]"
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                      <span>{t.admin.userIdLabel}</span>
                      <input
                        type="text"
                        dir="ltr"
                        required
                        minLength={3}
                        maxLength={32}
                        pattern="[A-Za-z0-9][A-Za-z0-9._\-]{2,31}"
                        value={editedUserId}
                        onChange={(e) => setEditedUserId(e.target.value)}
                        placeholder={t.admin.userIdPlaceholder}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-[#242827]"
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                      <span>OTP Phone Number</span>
                      <input
                        type="tel"
                        dir="ltr"
                        value={editedPhoneNumber}
                        onChange={(e) => setEditedPhoneNumber(e.target.value)}
                        placeholder="e.g. +966 54 123 4892"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-[#242827]"
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                      <span>{t.admin.emailLabel}</span>
                      <input
                        type="email"
                        dir="ltr"
                        value={editedEmail}
                        onChange={(e) => setEditedEmail(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-[#242827]"
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                      <span>{t.admin.newPasswordLabel}</span>
                      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 focus-within:border-[#00653B] dark:border-white/10 dark:bg-[#242827] dark:focus-within:border-[#7DD3AC]">
                        <input
                          type={showEditPassword ? "text" : "password"}
                          dir="ltr"
                          autoComplete="new-password"
                          minLength={8}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Leave blank to keep existing"
                          className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowEditPassword((v) => !v)}
                          aria-label={showEditPassword ? "Hide password" : "Show password"}
                          className="shrink-0 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                        >
                          {showEditPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </label>
                    <div className="grid gap-2.5 border-t border-slate-200 pt-3 sm:grid-cols-2 dark:border-white/10">
                      {(
                        [
                          { key: "fullNameAr", label: "Arabic Name (الاسم بالعربي)", ltr: false },
                          { key: "idVersion", label: "Resident ID Version (e.g. 1)", ltr: true },
                          { key: "nationality", label: "Nationality (English)", ltr: false },
                          { key: "nationalityAr", label: "Nationality Arabic (الجنسية)", ltr: false },
                          { key: "occupation", label: "Occupation (English)", ltr: false },
                          { key: "occupationAr", label: "Occupation Arabic (المهنة)", ltr: false },
                          { key: "sponsorName", label: "Sponsor Name", ltr: false },
                          { key: "sponsorNameAr", label: "Sponsor Name Arabic (اسم صاحب العمل)", ltr: false },
                          { key: "sponsorId", label: "Sponsor ID Number", ltr: true },
                          { key: "idIssuePlaceAr", label: "Issue Place Arabic (مكان الإصدار)", ltr: false },
                          { key: "workRegionAr", label: "Work Region Arabic (مكان العمل)", ltr: false },
                          { key: "birthCity", label: "Birth City", ltr: false },
                          { key: "birthCountry", label: "Birth Country/Region", ltr: false },
                          { key: "birthPlaceAr", label: "Birth Place Arabic (مكان الميلاد)", ltr: false },
                          { key: "dateOfBirth", label: "Date of Birth (YYYY/MM/DD or DD/MM/YYYY)", ltr: true },
                          { key: "maritalStatus", label: "Marital Status (e.g. SINGLE)", ltr: false },
                          { key: "religion", label: "Religion", ltr: false },
                          { key: "religionAr", label: "Religion Arabic (الديانة)", ltr: false },
                          { key: "sponsorshipTransfers", label: "Sponsorship Transfers", ltr: true },
                          { key: "workPermit", label: "Work Permit", ltr: false },
                          { key: "travelStatus", label: "Travel Status (e.g. Inside)", ltr: false },
                          { key: "borderNumber", label: "Border Number", ltr: true },
                          { key: "bloodType", label: "Blood Type (e.g. B+)", ltr: true },
                          { key: "idIssueDate", label: "Resident ID Issuing Date", ltr: true },
                          { key: "idExpiry", label: "Resident ID Expiry (YYYY/MM/DD or DD/MM/YYYY)", ltr: true },
                          { key: "licenseType", label: "License Type (e.g. Motorcycle)", ltr: false },
                          { key: "licenseIssueDate", label: "License Issuing Date", ltr: true },
                          { key: "licenseExpiry", label: "License Expiry (DD/MM/YYYY)", ltr: true },
                          { key: "passportNumber", label: "Passport Number", ltr: true },
                          { key: "passportType", label: "Passport Type (e.g. Normal)", ltr: false },
                          { key: "passportIssueDate", label: "Passport Issuing Date", ltr: true },
                          { key: "passportExpiry", label: "Passport Expiry (DD/MM/YYYY)", ltr: true },
                          { key: "passportIssueCity", label: "Passport Issuing City", ltr: false },
                          { key: "passportDeposit", label: "Passport Amount Deposit (e.g. SAR 0.00)", ltr: true },
                          { key: "passportStatus", label: "Passport Status (e.g. Active / Valid)", ltr: false },
                          { key: "healthIssueDate", label: "Health Insurance Issuing Date", ltr: true },
                          { key: "healthExpiryDate", label: "Health Insurance Expiry Date", ltr: true },
                          { key: "hajjStatus", label: "Hajj Status (e.g. Eligible for Hajj)", ltr: false },
                          { key: "lastHajjYear", label: "Last Hajj Year", ltr: true },
                        ] as const
                      ).map((field) => (
                        <input
                          key={field.key}
                          type="text"
                          dir={field.ltr ? "ltr" : undefined}
                          placeholder={field.label}
                          value={editedDetails[field.key] || ""}
                          onChange={(e) =>
                            setEditedDetails((d) => ({ ...d, [field.key]: e.target.value }))
                          }
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-white/10 dark:bg-[#242827]"
                        />
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={savingCredentials}
                        className="flex-1 rounded-lg bg-[#0B6E4F] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                      >
                        {savingCredentials ? t.dashboard.saving : t.admin.saveCredentials}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCredentialsFor(null)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-white/10"
                      >
                        {t.common.cancel}
                      </button>
                    </div>
                  </form>
                )}
              </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "assets" && (
        <div className="space-y-5">
          <section className="space-y-4 rounded-2xl border border-[#00653B]/25 bg-white p-5 shadow-sm dark:border-[#B3E2CA]/20 dark:bg-[#313235]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <QrCode className="h-4 w-4 text-[#00653B] dark:text-[#B3E2CA]" />
                  Default QR Code (All Users)
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
                  Upload one QR code image here — it will automatically be shown to every user instead of a generated QR code.
                </p>
              </div>
              <span className="rounded-full bg-[#00653B]/10 px-2.5 py-1 text-[10px] font-semibold text-[#00653B] dark:bg-[#B3E2CA]/15 dark:text-[#B3E2CA]">
                Global Default
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <QrPreview
                value="default-qr"
                size={112}
                revision={globalQr?.updatedAt || "none"}
              />
              <div className="space-y-2">
                {globalQr ? (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Current: <span className="font-mono font-semibold">{globalQr.originalName}</span>{" "}
                    <span className="text-slate-400">
                      ({new Date(globalQr.updatedAt).toLocaleDateString()})
                    </span>
                  </p>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No default QR code uploaded yet.
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#00653B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#005230] dark:bg-[#B3E2CA] dark:text-[#003820]">
                    {globalQrBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5" />
                    )}
                    {globalQr ? "Replace QR Image" : "Upload QR Image"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={globalQrBusy}
                      onChange={(event) => {
                        const file = event.currentTarget.files?.[0];
                        event.currentTarget.value = "";
                        if (file) {
                          void handleGlobalQrUpload(file);
                        }
                      }}
                    />
                  </label>
                  {globalQr && (
                    <button
                      type="button"
                      disabled={globalQrBusy}
                      onClick={() => void handleGlobalQrDelete()}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60 dark:bg-rose-950/60 dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove QR
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#313235]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold">
                  <ImagePlus className="h-4 w-4 text-[#00653B] dark:text-[#B3E2CA]" />
                  {t.admin.assetUploadTitle}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
                  {t.admin.assetUploadDesc}
                </p>
              </div>
              <span className="rounded-full bg-[#00653B]/10 px-2.5 py-1 text-[10px] font-semibold text-[#00653B] dark:bg-[#B3E2CA]/15 dark:text-[#B3E2CA]">
                Cloudinary Authenticated Vault
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>{t.admin.targetUser}</span>
                <select
                  value={assetTargetUserId}
                  onChange={(event) => setAssetTargetUserId(event.target.value)}
                  disabled={users.length === 0}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-white/10 dark:bg-[#191919]"
                >
                  {users.length === 0 ? (
                    <option value="">{t.admin.chooseUser}</option>
                  ) : (
                    users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.fullName} ({user.userId || user.passCode})
                      </option>
                    ))
                  )}
                </select>
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>{t.admin.assetKind}</span>
                <select
                  value={assetTargetKind}
                  onChange={(event) => setAssetTargetKind(event.target.value as UserAssetKind)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-white/10 dark:bg-[#191919]"
                >
                  <option value="id-card">{t.admin.idKind}</option>
                  <option value="driving-license">{t.admin.drivingLicenseKind}</option>
                  <option value="passport">{t.admin.passportKind}</option>
                  <option value="visa">{t.admin.visaKind}</option>
                  <option value="profile-photo">{t.admin.photoKind}</option>
                </select>
              </label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs font-semibold text-slate-700 hover:border-[#00653B] dark:border-white/15 dark:bg-[#191919] dark:text-slate-200">
                {assetBusy === `${assetTargetUserId}:${assetTargetKind}` ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImagePlus className="h-4 w-4" />
                )}
                {t.admin.chooseImage}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={!assetTargetUserId || assetBusy !== null}
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = "";
                    if (file) {
                      void handleAdminAssetUpload(assetTargetUserId, assetTargetKind, file);
                    }
                  }}
                />
              </label>
            </div>
          </section>

          {/* Filter pills by user so images are organized per user folder */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAssetFilterUserId("all")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                assetFilterUserId === "all"
                  ? "bg-[#00653B] text-white dark:bg-[#B3E2CA] dark:text-[#003820]"
                  : "bg-white text-slate-600 dark:bg-[#313235] dark:text-slate-300"
              }`}
            >
              All Users ({assets.length})
            </button>
            {users.map((u) => {
              const count = assets.filter((a) => a.owner?.id === u.id).length;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setAssetFilterUserId(u.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    assetFilterUserId === u.id
                      ? "bg-[#00653B] text-white dark:bg-[#B3E2CA] dark:text-[#003820]"
                      : "bg-white text-slate-600 dark:bg-[#313235] dark:text-slate-300"
                  }`}
                >
                  {u.fullName} ({count}/5)
                </button>
              );
            })}
          </div>

          <div className="space-y-4">
            {users
              .filter((u) => assetFilterUserId === "all" || assetFilterUserId === u.id)
              .map((ownerUser) => {
                const slotDefs: { kind: UserAssetKind; label: string }[] = [
                  { kind: "profile-photo", label: t.admin.photoKind },
                  { kind: "id-card", label: t.admin.idKind },
                  { kind: "driving-license", label: t.admin.drivingLicenseKind },
                  { kind: "passport", label: t.admin.passportKind },
                  { kind: "visa", label: t.admin.visaKind },
                ];
                const userAssets = assets.filter((a) => a.owner?.id === ownerUser.id);

                return (
                  <section
                    key={ownerUser.id}
                    className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#313235]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-white/10">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00653B]/10 text-[#00653B] dark:bg-[#B3E2CA]/15 dark:text-[#B3E2CA]">
                          <UserRound className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {ownerUser.fullName}
                          </h3>
                          <p dir="ltr" className="text-[11px] text-slate-500 dark:text-slate-300">
                            ID: {ownerUser.userId || ownerUser.passCode}
                            {ownerUser.email ? ` • ${ownerUser.email}` : ""}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#00653B]/10 px-2.5 py-1 text-[11px] font-semibold text-[#00653B] dark:bg-[#191919] dark:text-[#B3E2CA]">
                        {userAssets.length} / 5 Uploaded
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {slotDefs.map((slot) => {
                        const asset = userAssets.find((a) => a.kind === slot.kind);
                        const uploadBusy = assetBusy === `${ownerUser.id}:${slot.kind}`;
                        return (
                          <article
                            key={slot.kind}
                            className="overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50 dark:border-white/10 dark:bg-[#191919]"
                          >
                            <div className="aspect-[1.6/1]">
                              {asset ? (
                                <ProtectedAssetImage
                                  token={getAuthToken() || ""}
                                  assetId={asset.id}
                                  revision={asset.updatedAt}
                                  alt={`${ownerUser.fullName} - ${slot.label}`}
                                  unavailableText={t.profile.imageUnavailable}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full flex-col items-center justify-center gap-1 text-slate-400">
                                  <FileImage className="h-6 w-6 opacity-60" />
                                  <span className="text-[11px]">{slot.label} empty</span>
                                </div>
                              )}
                            </div>
                            <div className="space-y-2 p-3">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-900 dark:text-white">
                                  {slot.label}
                                </span>
                                {asset && (
                                  <span dir="ltr" className="text-[10px] text-slate-400">
                                    {new Date(asset.updatedAt).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                              {asset && (
                                <p dir="ltr" className="truncate text-[10px] text-slate-400">
                                  {asset.originalName}
                                </p>
                              )}
                              <div className="flex flex-wrap items-center gap-1.5">
                                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#00653B] px-2.5 py-1.5 text-[11px] font-semibold text-white">
                                  {uploadBusy ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <ImagePlus className="h-3 w-3" />
                                  )}
                                  {asset ? t.admin.replaceAsset : t.profile.upload}
                                  <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    className="sr-only"
                                    disabled={assetBusy !== null}
                                    onChange={(event) => {
                                      const file = event.currentTarget.files?.[0];
                                      event.currentTarget.value = "";
                                      if (file) {
                                        void handleAdminAssetUpload(ownerUser.id, slot.kind, file);
                                      }
                                    }}
                                  />
                                </label>
                                {asset && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => void handleAdminAssetDownload(asset)}
                                      disabled={assetBusy === `download:${asset.id}`}
                                      className="inline-flex items-center gap-1 rounded-lg bg-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 dark:bg-white/10 dark:text-slate-200"
                                    >
                                      <Download className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleAdminAssetDelete(asset)}
                                      disabled={assetBusy === `delete:${asset.id}`}
                                      className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
          </div>
        </div>
      )}

      {tab === "services" && (
        <div className="space-y-3">
          {services.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500 dark:border-white/10 dark:bg-[#242827]">
              {t.admin.noData}
            </div>
          ) : (
            services.map((srv) => (
              <div
                key={srv.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#242827]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span dir="ltr" className="font-mono text-[11px] text-slate-500">
                        {srv.referenceCode}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium dark:bg-[#171A19]">
                        {t.dashboard.services[srv.serviceType].title}
                      </span>
                      <span className="rounded-full bg-[#0B6E4F]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0B6E4F] dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]">
                        {t.dashboard.statuses[srv.status]}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold">{srv.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {srv.ownerName}
                      {srv.ownerEmail && (
                        <> (<span dir="ltr">{srv.ownerEmail}</span>)</>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {srv.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => void handleServiceStatus(srv.id, "approved")}
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
                      >
                        <CheckCircle2 className="h-3 w-3" /> {t.dashboard.approve}
                      </button>
                    )}
                    {srv.status !== "completed" && srv.status !== "cancelled" && (
                      <button
                        type="button"
                        onClick={() => void handleServiceStatus(srv.id, "completed")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#0B6E4F] dark:bg-emerald-950/60 dark:text-[#7DD3AC]"
                      >
                        <CheckCircle2 className="h-3 w-3" /> {t.dashboard.complete}
                      </button>
                    )}
                    {srv.status !== "cancelled" && srv.status !== "completed" && (
                      <button
                        type="button"
                        onClick={() => void handleServiceStatus(srv.id, "cancelled")}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                      >
                        <XCircle className="h-3 w-3" /> {t.dashboard.cancelReq}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "directory" && (
        <div className="space-y-3">
          {records.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500 dark:border-white/10 dark:bg-[#242827]">
              {t.admin.noData}
            </div>
          ) : (
            records.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#242827]"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span dir="ltr" className="font-mono text-[11px] text-slate-500">
                      {rec.permitCode}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase dark:bg-[#171A19]">
                      {rec.category}
                    </span>
                    <span className="rounded-full bg-[#0B6E4F]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0B6E4F] dark:bg-[#7DD3AC]/15 dark:text-[#7DD3AC]">
                      {t.directory.statuses[rec.status]}
                    </span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold">{rec.fullName}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {rec.relationOrRole} • {rec.ownerName}
                  </p>
                </div>

                <div className="flex gap-1.5">
                  {rec.status !== "active" && (
                    <button
                      type="button"
                      onClick={() => void handleDirectoryStatus(rec.id, "active")}
                      className="rounded-lg bg-[#0B6E4F] px-3 py-1.5 text-[11px] font-semibold text-white"
                    >
                      {t.admin.activateBtn}
                    </button>
                  )}
                  {rec.status !== "suspended" && (
                    <button
                      type="button"
                      onClick={() => void handleDirectoryStatus(rec.id, "suspended")}
                      className="rounded-lg bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    >
                      {t.admin.suspendBtn}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "desks" && (
        <div className="grid gap-6 lg:grid-cols-5">
          <form
            onSubmit={handleAddDesk}
            className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-2 dark:border-white/10 dark:bg-[#242827]"
          >
            <h2 className="text-sm font-semibold">{t.admin.addDeskTitle}</h2>
            <input
              type="text"
              dir="ltr"
              required
              value={deskCode}
              onChange={(e) => setDeskCode(e.target.value.toUpperCase())}
              placeholder={t.admin.deskCodePlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs uppercase outline-none focus:border-[#0B6E4F] dark:border-white/10 dark:bg-[#171A19]"
            />
            <input
              type="text"
              required
              value={deskNameEn}
              onChange={(e) => setDeskNameEn(e.target.value)}
              placeholder={t.admin.deskNameEnPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#0B6E4F] dark:border-white/10 dark:bg-[#171A19]"
            />
            <input
              type="text"
              required
              value={deskCityEn}
              onChange={(e) => setDeskCityEn(e.target.value)}
              placeholder={t.admin.deskCityEnPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#0B6E4F] dark:border-white/10 dark:bg-[#171A19]"
            />
            <input
              type="text"
              required
              value={deskTerminal}
              onChange={(e) => setDeskTerminal(e.target.value)}
              placeholder={t.admin.deskTerminalPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#0B6E4F] dark:border-white/10 dark:bg-[#171A19]"
            />
            <input
              type="text"
              dir="ltr"
              required
              value={deskHours}
              onChange={(e) => setDeskHours(e.target.value)}
              placeholder={t.admin.deskHoursPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#0B6E4F] dark:border-white/10 dark:bg-[#171A19]"
            />
            <button
              type="submit"
              disabled={creatingDesk}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B6E4F] py-2.5 text-xs font-semibold text-white hover:bg-[#09593F]"
            >
              <Plus className="h-4 w-4" />
              {t.admin.addDeskBtn}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-3">
            {locations.map((loc) => (
              <div
                key={loc.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#242827]"
              >
                <div>
                  <span dir="ltr" className="font-mono text-[11px] font-semibold text-slate-500">
                    {loc.code}
                  </span>
                  <h3 className="text-sm font-semibold">
                    {lang === "ar" ? loc.nameAr : loc.nameEn}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === "ar" ? loc.cityAr : loc.cityEn} • {loc.terminal}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteDesk(loc.id)}
                  className="rounded-lg bg-rose-50 p-2 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Admin-only Server Connection utility */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#242827]">
        <button
          type="button"
          onClick={() => setServerOpen((prev) => !prev)}
          className="flex w-full items-center justify-between text-start"
        >
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Server className="h-4 w-4 text-[#0B6E4F] dark:text-[#6EE7B7]" />
            <span>{t.other.serverConfigBtn} (Admin Only)</span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {serverOpen ? "Hide" : "Configure"}
          </span>
        </button>

        {serverOpen && (
          <form onSubmit={handleSaveServerUrl} className="mt-3 space-y-2.5">
            <div className="flex flex-wrap gap-2">
              <input
                type="url"
                dir="ltr"
                value={customApiInput}
                onChange={(e) => setCustomApiInput(e.target.value)}
                placeholder={t.other.serverConfigPlaceholder}
                className="min-w-[220px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#0B6E4F] dark:border-white/10 dark:bg-[#191D1C]"
              />
              <button
                type="submit"
                disabled={testingServer}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B6E4F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#09593F] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {testingServer ? "Testing..." : t.common.saveAndTest}
              </button>
              <button
                type="button"
                onClick={handleResetServerUrl}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
              >
                Reset
              </button>
            </div>
            {serverStatus && (
              <p
                className={`rounded-xl px-3 py-2 text-xs font-medium ${
                  serverStatus.ok
                    ? "bg-emerald-50 text-[#0B6E4F] dark:bg-emerald-950/50 dark:text-emerald-300"
                    : "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                }`}
              >
                {serverStatus.text}
              </p>
            )}
          </form>
        )}
      </section>
    </div>
  );
}
