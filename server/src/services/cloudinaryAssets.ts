import crypto from "crypto";
import {
  v2 as cloudinary,
  type UploadApiErrorResponse,
  type UploadApiResponse,
} from "cloudinary";
import { UserAsset, type IUserAsset, type UserAssetKind, type UserAssetMimeType } from "../models/UserAsset";
import { GlobalAsset, type GlobalAssetKey, type IGlobalAsset } from "../models/GlobalAsset";

const MAX_ASSET_BYTES = 8 * 1024 * 1024;

export class CloudinaryConfigurationError extends Error {}
export class CloudinaryOperationError extends Error {}

export function getConfiguredCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new CloudinaryConfigurationError("Cloudinary is not configured.");
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
  return cloudinary;
}

export function detectImageMime(buffer: Buffer): UserAssetMimeType | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

function safeOriginalName(name: string): string {
  const basename = name.replace(/\\/g, "/").split("/").pop() || "image";
  return basename.replace(/[^\w.-]/g, "_").slice(0, 160) || "image";
}

async function uploadToCloudinary(
  buffer: Buffer,
  publicId: string
): Promise<UploadApiResponse> {
  const client = getConfiguredCloudinary();
  try {
    return await new Promise<UploadApiResponse>((resolve, reject) => {
      client.uploader
        .upload_stream(
          {
            resource_type: "image",
            type: "authenticated",
            public_id: publicId,
            overwrite: false,
            allowed_formats: ["jpg", "jpeg", "png", "webp"],
            headers: "X-Robots-Tag: noindex",
          },
          (error?: UploadApiErrorResponse, result?: UploadApiResponse) => {
            if (error) {
              reject(error);
              return;
            }
            if (!result) {
              reject(new Error("Cloudinary returned no upload result."));
              return;
            }
            resolve(result);
          }
        )
        .end(buffer);
    });
  } catch {
    throw new CloudinaryOperationError("Cloudinary upload failed.");
  }
}

async function destroyCloudinaryAsset(publicId: string): Promise<void> {
  const client = getConfiguredCloudinary();
  let result: { result?: string };
  try {
    result = await client.uploader.destroy(publicId, {
      resource_type: "image",
      type: "authenticated",
      invalidate: true,
    });
  } catch {
    throw new CloudinaryOperationError("Cloudinary delete failed.");
  }

  if (result.result !== "ok" && result.result !== "not found") {
    throw new CloudinaryOperationError("Cloudinary delete failed.");
  }
}

export async function storeUserAsset(
  ownerId: string,
  kind: UserAssetKind,
  buffer: Buffer,
  mimeType: UserAssetMimeType,
  originalName: string
): Promise<IUserAsset> {
  const oldAsset = await UserAsset.findOne({ ownerId, kind });
  const publicId = `aerodesk/${ownerId}/${kind}/${crypto.randomUUID()}`;
  const uploaded = await uploadToCloudinary(buffer, publicId);

  let asset: IUserAsset | null;
  try {
    asset = await UserAsset.findOneAndUpdate(
      { ownerId, kind },
      {
        $set: {
          publicId: uploaded.public_id,
          version: uploaded.version,
          format: uploaded.format,
          mimeType,
          bytes: uploaded.bytes,
          originalName: safeOriginalName(originalName),
        },
        $setOnInsert: { ownerId, kind },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
  } catch {
    try {
      await destroyCloudinaryAsset(uploaded.public_id);
    } catch {
      console.error("[assets/upload] Failed to remove an unlinked Cloudinary image.");
    }
    throw new Error("Failed to save uploaded image metadata.");
  }

  if (!asset) {
    throw new Error("Failed to save uploaded image metadata.");
  }

  if (oldAsset && oldAsset.publicId !== uploaded.public_id) {
    try {
      await destroyCloudinaryAsset(oldAsset.publicId);
    } catch {
      console.error("[assets/replace] Previous Cloudinary image could not be removed.");
    }
  }

  return asset;
}

export async function removeUserAsset(
  ownerId: string,
  kind: UserAssetKind
): Promise<boolean> {
  const asset = await UserAsset.findOne({ ownerId, kind });
  if (!asset) return false;

  await destroyCloudinaryAsset(asset.publicId);
  await UserAsset.deleteOne({ _id: asset._id });
  return true;
}

export async function removeAssetById(assetId: string): Promise<boolean> {
  const asset = await UserAsset.findById(assetId);
  if (!asset) return false;

  await destroyCloudinaryAsset(asset.publicId);
  await UserAsset.deleteOne({ _id: asset._id });
  return true;
}

export function sanitizeUserAsset(asset: IUserAsset) {
  return {
    id: asset._id.toString(),
    kind: asset.kind,
    originalName: asset.originalName,
    mimeType: asset.mimeType,
    bytes: asset.bytes,
    createdAt: asset.createdAt,
    updatedAt: asset.updatedAt,
  };
}

export async function sendUserAssetContent(
  asset: IUserAsset | IGlobalAsset,
  res: import("express").Response,
  download: boolean
): Promise<void> {
  const client = getConfiguredCloudinary();
  const downloadUrl = client.utils.private_download_url(asset.publicId, asset.format, {
    resource_type: "image",
    type: "authenticated",
    expires_at: Math.floor(Date.now() / 1000) + 60,
  });

  let response: globalThis.Response;
  try {
    response = await fetch(downloadUrl, { signal: AbortSignal.timeout(45_000) });
  } catch {
    console.error("[assets/content] Cloudinary image retrieval failed.");
    res.status(502).json({ ok: false, message: "Unable to retrieve image from Cloudinary." });
    return;
  }

  if (!response.ok) {
    console.error(`[assets/content] Cloudinary returned status ${response.status}.`);
    res.status(502).json({ ok: false, message: "Unable to retrieve image from Cloudinary." });
    return;
  }

  let content: Buffer;
  try {
    content = Buffer.from(await response.arrayBuffer());
  } catch (err) {
    console.error("[assets/content] Cloudinary response could not be read:", err instanceof Error ? err.message : err);
    if (!res.headersSent) {
      res.status(502).json({ ok: false, message: "Unable to retrieve image from Cloudinary." });
    }
    return;
  }

  if (content.length > MAX_ASSET_BYTES) {
    res.status(502).json({ ok: false, message: "Stored image exceeds the allowed size." });
    return;
  }

  const filename = asset.originalName.replace(/["\r\n]/g, "_");
  res
    .status(200)
    .set({
      "Cache-Control": "private, no-store",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
      "Content-Type": asset.mimeType,
      "X-Content-Type-Options": "nosniff",
    })
    .send(content);
}

export function sanitizeGlobalAsset(asset: IGlobalAsset) {
  return {
    id: asset._id.toString(),
    key: asset.key,
    originalName: asset.originalName,
    mimeType: asset.mimeType,
    bytes: asset.bytes,
    createdAt: asset.createdAt,
    updatedAt: asset.updatedAt,
  };
}

export async function storeGlobalAsset(
  key: GlobalAssetKey,
  buffer: Buffer,
  mimeType: UserAssetMimeType,
  originalName: string
): Promise<IGlobalAsset> {
  const oldAsset = await GlobalAsset.findOne({ key });
  const publicId = `aerodesk/global/${key}/${crypto.randomUUID()}`;
  const uploaded = await uploadToCloudinary(buffer, publicId);

  let asset: IGlobalAsset | null;
  try {
    asset = await GlobalAsset.findOneAndUpdate(
      { key },
      {
        $set: {
          publicId: uploaded.public_id,
          version: uploaded.version,
          format: uploaded.format,
          mimeType,
          bytes: uploaded.bytes,
          originalName: safeOriginalName(originalName),
        },
        $setOnInsert: { key },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
  } catch {
    try {
      await destroyCloudinaryAsset(uploaded.public_id);
    } catch {
      console.error("[global-assets/upload] Failed to remove an unlinked Cloudinary image.");
    }
    throw new Error("Failed to save uploaded global image metadata.");
  }

  if (!asset) {
    throw new Error("Failed to save uploaded global image metadata.");
  }

  if (oldAsset && oldAsset.publicId !== uploaded.public_id) {
    try {
      await destroyCloudinaryAsset(oldAsset.publicId);
    } catch {
      console.error("[global-assets/replace] Previous Cloudinary image could not be removed.");
    }
  }

  return asset;
}

export async function removeGlobalAsset(key: GlobalAssetKey): Promise<boolean> {
  const asset = await GlobalAsset.findOne({ key });
  if (!asset) return false;

  await destroyCloudinaryAsset(asset.publicId);
  await GlobalAsset.deleteOne({ _id: asset._id });
  return true;
}
