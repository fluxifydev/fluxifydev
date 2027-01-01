"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import type { CmsMediaItem, CmsService } from "@/lib/cms-types";
import ImagePickerField from "./ImagePickerField";

interface ServicePageEditorModalProps {
  open: boolean;
  service: CmsService | null;
  mediaItems?: CmsMediaItem[];
  onMediaChanged?: () => Promise<void> | void;
  onClose: () => void;
  onSaved: (updated: CmsService, openPreviewAfter: boolean) => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export default function ServicePageEditorModal({
  open,
  service,
  mediaItems = [],
  onMediaChanged,
  onClose,
  onSaved,
  onNotify,
}: ServicePageEditorModalProps) {
  const [draft, setDraft] = useState<CmsService | null>(null);
  const [selectedSection, setSelectedSection] = useState<string>("hero");
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && service) {
      const clone = structuredClone(service);
      if (!Array.isArray(clone.contentSections)) clone.contentSections = [];
      setDraft(clone);
      setSelectedSection("hero");
      setDevice("desktop");
    } else {
      setDraft(null);
    }
  }, [open, service]);

  if (!open || !draft) return null;

  async function commitChanges(publishNow: boolean, openPreviewAfter: boolean) {
    if (!draft) return;
    setSaving(true);
    try {
      const res = await adminFetch(`/api/cms/services/${encodeURIComponent(draft.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...draft,
          status: publishNow ? "Published" : draft.status,
          isPublished: publishNow ? true : draft.isPublished,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Failed to update page", "error");
        return;
      }
      onSaved(data as CmsService, openPreviewAfter);
    } catch {
      onNotify("Network error updating page", "error");
    } finally {
      setSaving(false);
    }
  }

  function addCustomSection() {
    if (!draft) return;
    const nextSections = [
      ...draft.contentSections,
      {
        id: `sec-${Date.now()}`,
        heading: "NEW CONTENT BLOCK",
        body: "Add custom details, deliverables, or supporting notes for this service.",
        enabled: true,
      },
    ];
    setDraft({ ...draft, contentSections: nextSections });
    setSelectedSection(`custom-${nextSections.length - 1}`);
  }

  function moveSectionUp(idx: number) {
    if (!draft || idx <= 0) return;
    const next = [...draft.contentSections];
    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
    setDraft({ ...draft, contentSections: next });
  }

  function toggleSectionEnabled(idx: number) {
    if (!draft) return;
    const next = [...draft.contentSections];
    next[idx] = { ...next[idx], enabled: next[idx].enabled === false };
    setDraft({ ...draft, contentSections: next });
  }

  const maxWidthClass =
    device === "mobile" ? "max-w-[375px]" : device === "tablet" ? "max-w-[768px]" : "max-w-full";

  const customIndex = selectedSection.startsWith("custom-")
    ? parseInt(selectedSection.replace("custom-", ""), 10)
    : -1;
  const activeCustomSection = customIndex >= 0 ? draft.contentSections[customIndex] : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-surface flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-labelledby="spe-title"
    >
      {/* Top Editor Toolbar */}
      <header className="h-16 bg-surface-container border-b border-border px-gutter-lg flex items-center justify-between gap-gutter-md shrink-0">
        <div className="flex items-center gap-gutter-md min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-gutter-xs text-on-surface-variant hover:text-on-surface font-label text-label-sm uppercase"
          >
            <span className="material-symbols-outlined">arrow_back</span>
            <span className="hidden sm:inline">DISCARD</span>
          </button>
          <div className="h-6 w-px bg-border" />
          <div className="min-w-0">
            <span className="font-label text-label-sm text-primary uppercase block leading-none">
              VISUAL PAGE EDITOR
            </span>
            <h3 id="spe-title" className="font-headline text-subhead-md text-on-surface uppercase truncate">
              {draft.name} (/services/{draft.slug})
            </h3>
          </div>
        </div>

        {/* Device Switcher */}
        <div
          className="hidden md:flex items-center border border-border bg-surface"
          role="group"
          aria-label="Preview viewport"
        >
          {(["desktop", "tablet", "mobile"] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDevice(d)}
              className={`px-gutter-md py-gutter-xs font-label text-label-sm uppercase ${
                device === d ? "bg-primary text-on-primary" : "text-on-surface-variant"
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-gutter-xs shrink-0">
          <button
            type="button"
            disabled={saving}
            onClick={() => commitChanges(false, true)}
            className="px-gutter-md py-gutter-xs bg-surface text-on-surface border border-border font-label text-label-sm uppercase hover:border-primary"
          >
            PREVIEW
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => commitChanges(false, false)}
            className="px-gutter-md py-gutter-xs bg-surface-container-high text-primary border border-border font-label text-label-sm uppercase hover:border-primary"
          >
            SAVE CHANGES
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => commitChanges(true, false)}
            className="px-gutter-md py-gutter-xs bg-primary text-on-primary font-label text-label-sm uppercase"
          >
            PUBLISH
          </button>
        </div>
      </header>

      {/* 3-Panel Body */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANEL */}
        <aside className="lg:col-span-3 bg-surface-container border-b lg:border-b-0 lg:border-r border-border p-gutter-lg overflow-y-auto flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-secondary-typography uppercase tracking-widest">
              PAGE SECTIONS
            </span>
            <button
              type="button"
              onClick={addCustomSection}
              className="font-label text-label-sm text-primary uppercase hover:underline"
            >
              + SECTION
            </button>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            {[
              { key: "hero", label: "Hero Section" },
              { key: "intro", label: "Service Introduction" },
              { key: "features", label: "What We Offer / Features" },
            ].map((item) => {
              const active = selectedSection === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSelectedSection(item.key)}
                  className={`w-full text-left px-gutter-md py-gutter-sm border flex items-center justify-between ${
                    active
                      ? "bg-surface-container-high border-primary text-primary"
                      : "bg-surface border-border text-on-surface hover:border-primary"
                  }`}
                >
                  <span className="font-label text-label-sm uppercase">{item.label}</span>
                  <span className="material-symbols-outlined text-body-md">edit</span>
                </button>
              );
            })}

            {draft.contentSections.map((sec, idx) => {
              const key = `custom-${idx}`;
              const active = selectedSection === key;
              return (
                <div
                  key={sec.id}
                  className={`p-gutter-sm border flex items-center justify-between gap-gutter-xs ${
                    active
                      ? "bg-surface-container-high border-primary"
                      : "bg-surface border-border"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedSection(key)}
                    className={`flex-1 text-left font-label text-label-sm uppercase truncate ${
                      sec.enabled === false
                        ? "text-secondary-typography line-through"
                        : "text-on-surface"
                    }`}
                  >
                    {sec.heading || `Custom Section ${idx + 1}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSectionUp(idx)}
                    className="text-on-surface-variant hover:text-primary"
                    aria-label="Move section up"
                  >
                    <span className="material-symbols-outlined text-body-md">arrow_upward</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSectionEnabled(idx)}
                    className={
                      sec.enabled === false ? "text-secondary-typography" : "text-primary"
                    }
                    aria-label="Toggle section visibility"
                  >
                    <span className="material-symbols-outlined text-body-md">
                      {sec.enabled === false ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </aside>

        {/* CENTER PANEL: Live Visual Preview */}
        <main className="lg:col-span-6 bg-surface p-gutter-lg overflow-y-auto flex justify-center">
          <div
            className={`w-full ${maxWidthClass} bg-surface border border-border transition-all duration-state-change`}
          >
            <div className="bg-surface text-on-surface">
              <div className="p-gutter-xl border-b border-border">
                <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                  HOME / SERVICES / {draft.name}
                </span>
                <h1 className="font-display text-headline-lg text-on-surface uppercase mt-gutter-sm">
                  {draft.heroHeadline}
                </h1>
                <p className="font-body text-body-lg text-on-surface-variant mt-gutter-sm">
                  {draft.heroDescription}
                </p>
                <div className="mt-gutter-md inline-flex px-gutter-lg py-gutter-sm bg-primary text-on-primary font-label text-label-sm uppercase">
                  {draft.heroCtaText || "START A PROJECT"}
                </div>
                <div className="mt-gutter-lg border border-border overflow-hidden">
                  <img
                    src={draft.heroImage || "/images/project_marketplace_choice.png"}
                    alt={draft.name}
                    className="w-full h-48 object-cover"
                  />
                </div>
              </div>

              <div className="p-gutter-xl border-b border-border bg-surface-container-low">
                <span className="font-label text-label-sm text-primary uppercase">
                  INTRODUCTION
                </span>
                <h2 className="font-headline text-subhead-lg text-on-surface uppercase mt-gutter-xs">
                  {draft.introductionHeading}
                </h2>
                <p className="font-body text-body-md text-on-surface-variant mt-gutter-xs">
                  {draft.introductionDescription}
                </p>
                {draft.introductionImage && (
                  <div className="mt-gutter-md border border-border overflow-hidden">
                    <img
                      src={draft.introductionImage}
                      alt={`${draft.name} introduction`}
                      className="w-full h-40 object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="p-gutter-xl">
                <span className="font-label text-label-sm text-primary uppercase block mb-gutter-md">
                  WHAT WE OFFER
                </span>
                <div
                  className={`grid grid-cols-1 ${
                    device === "mobile" ? "" : "md:grid-cols-2"
                  } gap-gutter-md`}
                >
                  {draft.features.map((f, i) => (
                    <div
                      key={i}
                      className="p-gutter-md bg-surface-container border border-border"
                    >
                      <span className="font-numeral text-headline-md text-primary">
                        0{i + 1}
                      </span>
                      <h5 className="font-headline text-subhead-md text-on-surface uppercase mt-gutter-xs">
                        {f.title}
                      </h5>
                      <p className="font-body text-body-md text-on-surface-variant mt-gutter-xs">
                        {f.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {draft.contentSections
                .filter((sec) => sec.enabled !== false)
                .map((sec) => (
                  <div
                    key={sec.id}
                    className="p-gutter-lg border-t border-border bg-surface-container flex flex-col gap-gutter-sm"
                  >
                    <h4 className="font-headline text-subhead-lg text-on-surface uppercase">
                      {sec.heading || "SECTION HEADING"}
                    </h4>
                    <p className="font-body text-body-md text-on-surface-variant">
                      {sec.body}
                    </p>
                    {sec.image && (
                      <img
                        src={sec.image}
                        alt={sec.heading || "Section visual"}
                        className="w-full h-40 object-cover border border-border"
                      />
                    )}
                  </div>
                ))}

              <div className="p-gutter-xl border-t border-border bg-surface-container flex items-center justify-between gap-gutter-md">
                <span className="font-headline text-subhead-lg text-on-surface uppercase block">
                  READY TO GET STARTED?
                </span>
                <span className="px-gutter-md py-gutter-xs bg-primary text-on-primary font-label text-label-sm uppercase">
                  DISCUSS YOUR PROJECT
                </span>
              </div>
            </div>
          </div>
        </main>

        {/* RIGHT PANEL: Properties Editor */}
        <aside className="lg:col-span-3 bg-surface-container border-t lg:border-t-0 lg:border-l border-border p-gutter-lg overflow-y-auto flex flex-col gap-gutter-md">
          <span className="font-label text-label-sm text-primary uppercase tracking-widest">
            SECTION PROPERTIES
          </span>

          {selectedSection === "hero" && (
            <div className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Hero Headline
                </span>
                <input
                  type="text"
                  value={draft.heroHeadline}
                  onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
                  className="w-full bg-surface text-on-surface border border-border px-gutter-sm py-gutter-xs font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Hero Description
                </span>
                <textarea
                  rows={3}
                  value={draft.heroDescription}
                  onChange={(e) => setDraft({ ...draft, heroDescription: e.target.value })}
                  className="w-full bg-surface text-on-surface border border-border px-gutter-sm py-gutter-xs font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  CTA Label
                </span>
                <input
                  type="text"
                  value={draft.heroCtaText}
                  onChange={(e) => setDraft({ ...draft, heroCtaText: e.target.value })}
                  className="w-full bg-surface text-on-surface border border-border px-gutter-sm py-gutter-xs font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>
              <ImagePickerField
                label="Hero Image"
                value={draft.heroImage || ""}
                onChange={(val) => setDraft({ ...draft, heroImage: val })}
                mediaItems={mediaItems}
                uploadType="project"
                onMediaChanged={onMediaChanged}
                onNotify={onNotify}
                compact
              />
            </div>
          )}

          {selectedSection === "intro" && (
            <div className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Introduction Heading
                </span>
                <input
                  type="text"
                  value={draft.introductionHeading}
                  onChange={(e) =>
                    setDraft({ ...draft, introductionHeading: e.target.value })
                  }
                  className="w-full bg-surface text-on-surface border border-border px-gutter-sm py-gutter-xs font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Introduction Description
                </span>
                <textarea
                  rows={4}
                  value={draft.introductionDescription}
                  onChange={(e) =>
                    setDraft({ ...draft, introductionDescription: e.target.value })
                  }
                  className="w-full bg-surface text-on-surface border border-border px-gutter-sm py-gutter-xs font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>
              <ImagePickerField
                label="Introduction Image"
                value={draft.introductionImage || ""}
                onChange={(val) => setDraft({ ...draft, introductionImage: val })}
                mediaItems={mediaItems}
                uploadType="project"
                onMediaChanged={onMediaChanged}
                onNotify={onNotify}
                compact
              />
            </div>
          )}

          {selectedSection === "features" && (
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  {draft.features.length} Features
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      features: [
                        ...draft.features,
                        { title: "New Feature", description: "Describe this capability." },
                      ],
                    })
                  }
                  className="font-label text-label-sm text-primary uppercase hover:underline"
                >
                  + ADD FEATURE
                </button>
              </div>
              <div className="flex flex-col gap-gutter-sm">
                {draft.features.map((f, idx) => (
                  <div
                    key={idx}
                    className="p-gutter-sm bg-surface border border-border flex flex-col gap-gutter-xs"
                  >
                    <input
                      type="text"
                      value={f.title}
                      onChange={(e) => {
                        const next = [...draft.features];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setDraft({ ...draft, features: next });
                      }}
                      className="w-full bg-surface-container text-on-surface border border-border px-gutter-xs py-1 font-body text-body-md rounded-none"
                    />
                    <textarea
                      rows={2}
                      value={f.description}
                      onChange={(e) => {
                        const next = [...draft.features];
                        next[idx] = { ...next[idx], description: e.target.value };
                        setDraft({ ...draft, features: next });
                      }}
                      className="w-full bg-surface-container text-on-surface border border-border px-gutter-xs py-1 font-body text-body-md rounded-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeCustomSection && (
            <div className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Section Heading
                </span>
                <input
                  type="text"
                  value={activeCustomSection.heading}
                  onChange={(e) => {
                    const next = [...draft.contentSections];
                    next[customIndex] = { ...next[customIndex], heading: e.target.value };
                    setDraft({ ...draft, contentSections: next });
                  }}
                  className="w-full bg-surface text-on-surface border border-border px-gutter-sm py-gutter-xs font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Section Body
                </span>
                <textarea
                  rows={5}
                  value={activeCustomSection.body}
                  onChange={(e) => {
                    const next = [...draft.contentSections];
                    next[customIndex] = { ...next[customIndex], body: e.target.value };
                    setDraft({ ...draft, contentSections: next });
                  }}
                  className="w-full bg-surface text-on-surface border border-border px-gutter-sm py-gutter-xs font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>
              <ImagePickerField
                label="Section Image (Optional)"
                value={activeCustomSection.image || ""}
                onChange={(val) => {
                  const next = [...draft.contentSections];
                  next[customIndex] = { ...next[customIndex], image: val };
                  setDraft({ ...draft, contentSections: next });
                }}
                mediaItems={mediaItems}
                uploadType="general"
                onMediaChanged={onMediaChanged}
                onNotify={onNotify}
                compact
              />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
