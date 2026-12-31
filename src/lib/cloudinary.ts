import crypto from "crypto";

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export function getCloudinaryConfig(): CloudinaryConfig | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

export function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string
): string {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== "")
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");

  return crypto
    .createHash("sha1")
    .update(`${toSign}${apiSecret}`)
    .digest("hex");
}

export interface CloudinaryUploadResult {
  public_id: string;
  secure_url: string;
  bytes: number;
  format: string;
  width: number;
  height: number;
  original_filename?: string;
}

export async function uploadToCloudinary(
  file: File,
  folder: string
): Promise<CloudinaryUploadResult> {
  const cfg = getCloudinaryConfig();
  if (!cfg) {
    throw new Error("Cloudinary credentials are not configured in .env.local.");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams({ folder, timestamp }, cfg.apiSecret);

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", cfg.apiKey);
  form.append("timestamp", String(timestamp));
  form.append("folder", folder);
  form.append("signature", signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    cfg.cloudName
  )}/image/upload`;

  const res = await fetch(endpoint, {
    method: "POST",
    body: form,
  });

  const data = (await res.json()) as CloudinaryUploadResult & {
    error?: { message?: string };
  };

  if (!res.ok) {
    throw new Error(data.error?.message || `Cloudinary upload failed (${res.status})`);
  }

  return data;
}

export interface CloudinaryResource {
  public_id: string;
  secure_url: string;
  bytes: number;
  format: string;
  created_at: string;
  folder?: string;
}

export async function listCloudinaryResources(
  maxResults = 50
): Promise<CloudinaryResource[]> {
  const cfg = getCloudinaryConfig();
  if (!cfg) {
    throw new Error("Cloudinary credentials are not configured.");
  }

  const auth = Buffer.from(`${cfg.apiKey}:${cfg.apiSecret}`).toString("base64");
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    cfg.cloudName
  )}/resources/image?max_results=${maxResults}&direction=desc`;

  const res = await fetch(endpoint, {
    headers: {
      Authorization: `Basic ${auth}`,
    },
    cache: "no-store",
  });

  const data = (await res.json()) as {
    resources?: CloudinaryResource[];
    error?: { message?: string };
  };

  if (!res.ok) {
    throw new Error(
      data.error?.message || `Cloudinary list failed (${res.status})`
    );
  }

  return data.resources || [];
}

export async function deleteFromCloudinary(publicId: string): Promise<void> {
  const cfg = getCloudinaryConfig();
  if (!cfg) return;

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams(
    { public_id: publicId, timestamp },
    cfg.apiSecret
  );

  const form = new FormData();
  form.append("public_id", publicId);
  form.append("api_key", cfg.apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    cfg.cloudName
  )}/image/destroy`;

  await fetch(endpoint, { method: "POST", body: form });
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
