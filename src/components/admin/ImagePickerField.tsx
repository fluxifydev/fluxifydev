"use client";

import { useRef, useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import type { CmsMediaItem } from "@/lib/cms-types";

interface ImagePickerFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  mediaItems: CmsMediaItem[];
  uploadType?: "project" | "team" | "general";
  onMediaChanged?: () => Promise<void> | void;
  onNotify?: (msg: string, type?: "success" | "error") => void;
  compact?: boolean;
}

export default function ImagePickerField({
  label,
  value,
  onChange,
  mediaItems,
  uploadType = "project",
  onMediaChanged,
  onNotify,
  compact = false,
}: ImagePickerFieldProps) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("type", uploadType);
      const res = await adminFetch("/api/cms/media", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to upload image to Cloudinary");
      }
      if (data.path) {
        onChange(String(data.path));
      }
      if (onMediaChanged) {
        await onMediaChanged();
      }
      onNotify?.(`Uploaded "${file.name}" to Cloudinary`);
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : "Image upload failed",
        "error"
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-xs">
      <span className="font-label text-label-sm text-on-surface-variant uppercase">
        {label}
      </span>

      <div className="flex items-start gap-gutter-sm">
        <div
          className={`${
            compact ? "w-14 h-14" : "w-20 h-16"
          } bg-surface border border-border overflow-hidden shrink-0 flex items-center justify-center`}
        >
          {value ? (
            <img
              src={value}
              alt={label}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="material-symbols-outlined text-on-surface-variant">
              image
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://res.cloudinary.com/... or /images/..."
            className="w-full bg-surface text-on-surface border border-border px-gutter-sm py-gutter-xs font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
          />
          <div className="flex flex-wrap items-center gap-gutter-xs">
            <button
              type="button"
              onClick={() => setGalleryOpen((prev) => !prev)}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 bg-surface border border-border text-on-surface hover:border-primary hover:text-primary font-label text-label-sm uppercase"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                perm_media
              </span>
              <span>{galleryOpen ? "CLOSE LIBRARY" : `MEDIA (${mediaItems.length})`}</span>
            </button>

            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 bg-primary text-on-primary font-label text-label-sm uppercase disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                cloud_upload
              </span>
              <span>{uploading ? "UPLOADING..." : "UPLOAD IMAGE"}</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>
        </div>
      </div>

      {galleryOpen && (
        <div className="mt-gutter-xs p-gutter-sm bg-surface border border-border max-h-56 overflow-y-auto grid grid-cols-3 sm:grid-cols-4 gap-gutter-xs">
          {mediaItems.map((m) => {
            const isSelected = value === m.path;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onChange(m.path);
                  setGalleryOpen(false);
                }}
                title={`${m.name}${m.source === "cloudinary" ? " (Cloudinary)" : ""}`}
                className={`group flex flex-col border text-left transition-colors ${
                  isSelected
                    ? "border-primary bg-surface-container"
                    : "border-border hover:border-primary"
                }`}
              >
                <div className="relative w-full h-16 bg-surface-container overflow-hidden">
                  <img
                    src={m.path}
                    alt={m.name}
                    className="w-full h-full object-cover"
                  />
                  {m.source === "cloudinary" && (
                    <span className="absolute top-1 left-1 px-1 bg-primary text-on-primary font-label text-[10px] uppercase">
                      CLOUD
                    </span>
                  )}
                </div>
                <span className="px-1 py-0.5 font-label text-[10px] text-on-surface truncate w-full">
                  {m.name}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
