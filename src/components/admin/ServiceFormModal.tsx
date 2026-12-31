"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import type {
  CmsMediaItem,
  CmsService,
  ServiceContentSection,
  ServiceFeature,
} from "@/lib/cms-types";

interface ServiceFormModalProps {
  open: boolean;
  service: CmsService | null;
  allServices: CmsService[];
  mediaItems?: CmsMediaItem[];
  onClose: () => void;
  onSaved: (saved: CmsService, openPreviewAfter: boolean) => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

const IMAGE_OPTIONS = [
  { label: "project_marketplace_choice.png", value: "/images/project_marketplace_choice.png" },
  { label: "project_coffee_house.png", value: "/images/project_coffee_house.png" },
  { label: "project_core_comet.png", value: "/images/project_core_comet.png" },
  { label: "project_cine_boopae.png", value: "/images/project_cine_boopae.png" },
  { label: "project_health_tracker.png", value: "/images/project_health_tracker.png" },
  { label: "project_kerala_solar.png", value: "/images/project_kerala_solar.png" },
];

function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export default function ServiceFormModal({
  open,
  service,
  allServices,
  mediaItems = [],
  onClose,
  onSaved,
  onNotify,
}: ServiceFormModalProps) {
  const dynamicImageOptions = [
    ...IMAGE_OPTIONS,
    ...mediaItems
      .filter((m) => !IMAGE_OPTIONS.some((o) => o.value === m.path))
      .map((m) => ({
        label: `${m.name}${m.source === "cloudinary" ? " (Cloudinary)" : ""}`,
        value: m.path,
      })),
  ];
  const [serviceNumber, setServiceNumber] = useState("01");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [category, setCategory] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [heroImage, setHeroImage] = useState("/images/project_marketplace_choice.png");
  const [isFeatured, setIsFeatured] = useState(true);

  const [heroHeadline, setHeroHeadline] = useState("");
  const [heroDescription, setHeroDescription] = useState("");
  const [heroCtaText, setHeroCtaText] = useState("START A PROJECT");
  const [heroCtaDestination, setHeroCtaDestination] = useState("/start-project");

  const [introHeading, setIntroHeading] = useState("");
  const [introDesc, setIntroDesc] = useState("");
  const [introImage, setIntroImage] = useState("/images/project_coffee_house.png");

  const [features, setFeatures] = useState<ServiceFeature[]>([]);
  const [contentSections, setContentSections] = useState<ServiceContentSection[]>([]);
  const [relatedServices, setRelatedServices] = useState<string[]>([]);
  const [seoTitle, setSeoTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [displayOrder, setDisplayOrder] = useState(1);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const nextNum = String(allServices.length + 1).padStart(2, "0");
    setSlugManuallyEdited(Boolean(service));
    setErrorMsg(null);
    setServiceNumber(service ? service.serviceNumber : nextNum);
    setName(service ? service.name : "");
    setSlug(service ? service.slug : "");
    setCategory(service ? service.category || "" : "");
    setShortDescription(service ? service.shortDescription : "");
    setHeroImage(service ? service.heroImage : "/images/project_marketplace_choice.png");
    setIsFeatured(service ? Boolean(service.isFeatured) : true);
    setHeroHeadline(service ? service.heroHeadline : "");
    setHeroDescription(service ? service.heroDescription : "");
    setHeroCtaText(service ? service.heroCtaText || "START A PROJECT" : "START A PROJECT");
    setHeroCtaDestination(service ? service.heroCtaDestination || "/start-project" : "/start-project");
    setIntroHeading(service ? service.introductionHeading || "" : "");
    setIntroDesc(service ? service.introductionDescription || "" : "");
    setIntroImage(service ? service.introductionImage : "/images/project_coffee_house.png");
    setFeatures(
      service && service.features.length
        ? structuredClone(service.features)
        : [{ title: "", description: "" }]
    );
    setContentSections(
      service && service.contentSections ? structuredClone(service.contentSections) : []
    );
    setRelatedServices(service ? [...(service.relatedServices || [])] : []);
    setSeoTitle(service ? service.seoTitle || "" : "");
    setMetaDescription(service ? service.metaDescription || "" : "");
    setDisplayOrder(service ? service.displayOrder || 1 : allServices.length + 1);
  }, [open, service, allServices.length]);

  if (!open) return null;

  async function submitWithStatus(
    statusMode: "Published" | "Draft" | "Unpublished",
    openPreviewAfter: boolean
  ) {
    const cleanSlug = slugify(slug);
    if (
      !serviceNumber.trim() ||
      !name.trim() ||
      !cleanSlug ||
      !shortDescription.trim() ||
      !heroHeadline.trim()
    ) {
      setErrorMsg(
        "Please fill in Service Number, Name, Unique Slug, Short Description, and Hero Headline."
      );
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await adminFetch("/api/cms/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: service?.id,
          serviceNumber: serviceNumber.trim(),
          name: name.trim(),
          slug: cleanSlug,
          category: category.trim() || "Digital Service",
          icon: service?.icon || "layers",
          shortDescription: shortDescription.trim(),
          heroHeadline: heroHeadline.trim(),
          heroDescription: heroDescription.trim() || shortDescription.trim(),
          heroImage,
          heroCtaText: heroCtaText.trim() || "START A PROJECT",
          heroCtaDestination: heroCtaDestination.trim() || "/start-project",
          introductionHeading: introHeading.trim() || name.trim().toUpperCase(),
          introductionDescription: introDesc.trim() || shortDescription.trim(),
          introductionImage: introImage,
          features: features.filter((f) => f.title.trim() || f.description.trim()),
          contentSections: contentSections.filter((s) => s.heading.trim() || s.body.trim()),
          relatedServices,
          seoTitle: seoTitle.trim() || `${name.trim()} | FLUXIFYDEV`,
          metaDescription: metaDescription.trim() || shortDescription.trim(),
          isFeatured,
          isPublished: statusMode === "Published",
          status: statusMode,
          displayOrder: Number(displayOrder) || allServices.length + 1,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to save service.");
        onNotify(data.error || "Failed to save service", "error");
        return;
      }
      onSaved(data as CmsService, openPreviewAfter);
    } catch {
      setErrorMsg("Network error saving service.");
      onNotify("Network error saving service", "error");
    } finally {
      setSaving(false);
    }
  }

  function moveFeature(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= features.length) return;
    const next = [...features];
    [next[idx], next[target]] = [next[target], next[idx]];
    setFeatures(next);
  }

  function moveSection(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= contentSections.length) return;
    const next = [...contentSections];
    [next[idx], next[target]] = [next[target], next[idx]];
    setContentSections(next);
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-surface bg-opacity-90 flex items-start justify-center p-gutter-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="svc-modal-title"
    >
      <div className="w-full max-w-4xl bg-surface-container border border-border my-gutter-lg flex flex-col">
        <div className="flex items-center justify-between border-b border-border px-gutter-xl py-gutter-lg bg-surface-container-high sticky top-0 z-10">
          <div>
            <span className="font-label text-label-sm text-primary uppercase tracking-widest">
              SERVICE CMS
            </span>
            <h3 id="svc-modal-title" className="font-headline text-subhead-lg text-on-surface uppercase">
              {service ? `EDIT SERVICE // ${service.name}` : "ADD NEW SERVICE"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close service modal"
            className="text-on-surface-variant hover:text-primary"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitWithStatus("Published", false);
          }}
          className="p-gutter-xl flex flex-col gap-gutter-2xl"
          noValidate
        >
          {/* 1. BASIC INFO */}
          <fieldset className="flex flex-col gap-gutter-md border-b border-border pb-gutter-xl">
            <legend className="font-label text-label-sm text-primary uppercase tracking-widest mb-gutter-sm">
              01 // BASIC INFORMATION
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Service Number *
                </span>
                <input
                  type="text"
                  required
                  value={serviceNumber}
                  onChange={(e) => setServiceNumber(e.target.value)}
                  placeholder="05"
                  className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs sm:col-span-2">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Service Name *
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!slugManuallyEdited) setSlug(slugify(e.target.value));
                  }}
                  placeholder="e.g. Brand Identity Systems"
                  className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  URL Slug * (/services/[slug])
                </span>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="brand-identity-systems"
                  className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Category
                </span>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Design & Strategy"
                  className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>
            </div>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                Short Description *
              </span>
              <textarea
                rows={2}
                required
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Concise overview shown on homepage & services discovery page..."
                className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md items-end">
              <label className="flex flex-col gap-gutter-xs sm:col-span-2">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Featured Image Path
                </span>
                <select
                  value={heroImage}
                  onChange={(e) => setHeroImage(e.target.value)}
                  className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                >
                  {dynamicImageOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-gutter-sm pb-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="bg-surface border-border text-primary focus:ring-0 rounded-none"
                />
                <span className="font-label text-label-sm text-on-surface uppercase">
                  Featured on Home
                </span>
              </label>
            </div>
          </fieldset>

          {/* 2. HERO SECTION */}
          <fieldset className="flex flex-col gap-gutter-md border-b border-border pb-gutter-xl">
            <legend className="font-label text-label-sm text-primary uppercase tracking-widest mb-gutter-sm">
              02 // SERVICE HERO SECTION
            </legend>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                Hero Headline *
              </span>
              <input
                type="text"
                required
                value={heroHeadline}
                onChange={(e) => setHeroHeadline(e.target.value)}
                placeholder="YOUR WEBSITE. YOUR IDENTITY. OUR DESIGN."
                className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                Hero Supporting Description
              </span>
              <textarea
                rows={2}
                value={heroDescription}
                onChange={(e) => setHeroDescription(e.target.value)}
                className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Hero CTA Label
                </span>
                <input
                  type="text"
                  value={heroCtaText}
                  onChange={(e) => setHeroCtaText(e.target.value)}
                  className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Hero CTA Destination
                </span>
                <input
                  type="text"
                  value={heroCtaDestination}
                  onChange={(e) => setHeroCtaDestination(e.target.value)}
                  className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>
            </div>
          </fieldset>

          {/* 3. SERVICE INTRODUCTION */}
          <fieldset className="flex flex-col gap-gutter-md border-b border-border pb-gutter-xl">
            <legend className="font-label text-label-sm text-primary uppercase tracking-widest mb-gutter-sm">
              03 // SERVICE INTRODUCTION
            </legend>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                Introduction Heading
              </span>
              <input
                type="text"
                value={introHeading}
                onChange={(e) => setIntroHeading(e.target.value)}
                placeholder="DESIGN THAT COMMANDS ATTENTION."
                className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                Introduction Description
              </span>
              <textarea
                rows={2}
                value={introDesc}
                onChange={(e) => setIntroDesc(e.target.value)}
                className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                Introduction Image
              </span>
              <select
                value={introImage}
                onChange={(e) => setIntroImage(e.target.value)}
                className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
              >
                {dynamicImageOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </fieldset>

          {/* 4. DYNAMIC FEATURES & BENEFITS */}
          <fieldset className="flex flex-col gap-gutter-md border-b border-border pb-gutter-xl">
            <div className="flex items-center justify-between">
              <legend className="font-label text-label-sm text-primary uppercase tracking-widest">
                04 // FEATURES &amp; BENEFITS
              </legend>
              <button
                type="button"
                onClick={() => setFeatures([...features, { title: "", description: "" }])}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-surface border border-border text-primary font-label text-label-sm uppercase hover:border-primary"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  add
                </span>
                <span>ADD FEATURE</span>
              </button>
            </div>
            <div className="flex flex-col gap-gutter-sm">
              {features.length === 0 ? (
                <p className="font-body text-body-md text-secondary-typography">
                  No features added yet. Click ADD FEATURE to create one.
                </p>
              ) : (
                features.map((f, idx) => (
                  <div
                    key={idx}
                    className="bg-surface border border-border p-gutter-md flex flex-col gap-gutter-sm"
                  >
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-label text-label-sm text-primary uppercase">
                        FEATURE 0{idx + 1}
                      </span>
                      <div className="flex items-center gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => moveFeature(idx, -1)}
                          aria-label="Move feature up"
                          className="w-7 h-7 border border-border text-on-surface-variant hover:text-primary inline-flex items-center justify-center"
                        >
                          <span className="material-symbols-outlined text-body-md">
                            arrow_upward
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => moveFeature(idx, 1)}
                          aria-label="Move feature down"
                          className="w-7 h-7 border border-border text-on-surface-variant hover:text-primary inline-flex items-center justify-center"
                        >
                          <span className="material-symbols-outlined text-body-md">
                            arrow_downward
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFeatures(features.filter((_, i) => i !== idx))}
                          aria-label="Remove feature"
                          className="w-7 h-7 border border-border text-error hover:border-error inline-flex items-center justify-center"
                        >
                          <span className="material-symbols-outlined text-body-md">delete</span>
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={f.title}
                      onChange={(e) => {
                        const next = [...features];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setFeatures(next);
                      }}
                      placeholder="Feature title"
                      className="w-full bg-surface-container text-on-surface border border-border px-gutter-sm py-gutter-xs font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    />
                    <textarea
                      rows={2}
                      value={f.description}
                      onChange={(e) => {
                        const next = [...features];
                        next[idx] = { ...next[idx], description: e.target.value };
                        setFeatures(next);
                      }}
                      placeholder="Feature description"
                      className="w-full bg-surface-container text-on-surface border border-border px-gutter-sm py-gutter-xs font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    />
                  </div>
                ))
              )}
            </div>
          </fieldset>

          {/* 5. ADDITIONAL CONTENT SECTIONS */}
          <fieldset className="flex flex-col gap-gutter-md border-b border-border pb-gutter-xl">
            <div className="flex items-center justify-between">
              <legend className="font-label text-label-sm text-primary uppercase tracking-widest">
                05 // ADDITIONAL CONTENT SECTIONS
              </legend>
              <button
                type="button"
                onClick={() =>
                  setContentSections([
                    ...contentSections,
                    { id: `sec-${Date.now()}`, heading: "", body: "", enabled: true },
                  ])
                }
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-surface border border-border text-primary font-label text-label-sm uppercase hover:border-primary"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  add
                </span>
                <span>ADD SECTION</span>
              </button>
            </div>
            <div className="flex flex-col gap-gutter-sm">
              {contentSections.length === 0 ? (
                <p className="font-body text-body-md text-secondary-typography">
                  No additional custom sections. Click ADD SECTION to append one.
                </p>
              ) : (
                contentSections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className="bg-surface border border-border p-gutter-md flex flex-col gap-gutter-sm"
                  >
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm">
                        <span className="font-label text-label-sm text-primary uppercase">
                          SECTION 0{idx + 1}
                        </span>
                        <label className="inline-flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={sec.enabled !== false}
                            onChange={(e) => {
                              const next = [...contentSections];
                              next[idx] = { ...next[idx], enabled: e.target.checked };
                              setContentSections(next);
                            }}
                            className="bg-surface border-border text-primary focus:ring-0 rounded-none"
                          />
                          <span className="font-label text-label-sm text-on-surface-variant uppercase">
                            ENABLED
                          </span>
                        </label>
                      </div>
                      <div className="flex items-center gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => moveSection(idx, -1)}
                          className="w-7 h-7 border border-border text-on-surface-variant hover:text-primary inline-flex items-center justify-center"
                        >
                          <span className="material-symbols-outlined text-body-md">
                            arrow_upward
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(idx, 1)}
                          className="w-7 h-7 border border-border text-on-surface-variant hover:text-primary inline-flex items-center justify-center"
                        >
                          <span className="material-symbols-outlined text-body-md">
                            arrow_downward
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setContentSections(contentSections.filter((_, i) => i !== idx))
                          }
                          className="w-7 h-7 border border-border text-error hover:border-error inline-flex items-center justify-center"
                        >
                          <span className="material-symbols-outlined text-body-md">delete</span>
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={sec.heading}
                      onChange={(e) => {
                        const next = [...contentSections];
                        next[idx] = { ...next[idx], heading: e.target.value };
                        setContentSections(next);
                      }}
                      placeholder="Section heading"
                      className="w-full bg-surface-container text-on-surface border border-border px-gutter-sm py-gutter-xs font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    />
                    <textarea
                      rows={2}
                      value={sec.body}
                      onChange={(e) => {
                        const next = [...contentSections];
                        next[idx] = { ...next[idx], body: e.target.value };
                        setContentSections(next);
                      }}
                      placeholder="Section content..."
                      className="w-full bg-surface-container text-on-surface border border-border px-gutter-sm py-gutter-xs font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    />
                  </div>
                ))
              )}
            </div>
          </fieldset>

          {/* 6. RELATED SERVICES & SEO */}
          <fieldset className="flex flex-col gap-gutter-md">
            <legend className="font-label text-label-sm text-primary uppercase tracking-widest mb-gutter-sm">
              06 // RELATED SERVICES &amp; SEO SETTINGS
            </legend>
            <div>
              <span className="font-label text-label-sm text-on-surface-variant uppercase block mb-gutter-xs">
                Related Services
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
                {allServices
                  .filter((item) => item.id !== service?.id)
                  .map((other) => (
                    <label
                      key={other.id}
                      className="flex items-center gap-gutter-xs p-gutter-xs bg-surface border border-border cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={relatedServices.includes(other.slug)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setRelatedServices([...relatedServices, other.slug]);
                          } else {
                            setRelatedServices(relatedServices.filter((s) => s !== other.slug));
                          }
                        }}
                        className="bg-surface border-border text-primary focus:ring-0 rounded-none"
                      />
                      <span className="font-label text-label-sm text-on-surface uppercase">
                        {other.name}
                      </span>
                    </label>
                  ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  SEO Title
                </span>
                <input
                  type="text"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder="Web Design Services | FLUXIFYDEV"
                  className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Display Order
                </span>
                <input
                  type="number"
                  min={1}
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(Number(e.target.value) || 1)}
                  className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>
            </div>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                Meta Description
              </span>
              <textarea
                rows={2}
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
              />
            </label>
          </fieldset>

          {errorMsg && <p className="font-label text-label-sm text-error">{errorMsg}</p>}

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-t border-border pt-gutter-lg">
            <button
              type="button"
              onClick={onClose}
              className="px-gutter-lg py-gutter-sm bg-surface text-on-surface border border-border font-label text-label-sm uppercase rounded-none hover:border-primary"
            >
              CANCEL
            </button>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                disabled={saving}
                onClick={() => submitWithStatus("Draft", false)}
                className="px-gutter-lg py-gutter-sm bg-surface text-on-surface border border-border font-label text-label-sm uppercase rounded-none hover:border-primary"
              >
                SAVE DRAFT
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => submitWithStatus(service?.status || "Draft", true)}
                className="px-gutter-lg py-gutter-sm bg-surface-container-high text-primary border border-border font-label text-label-sm uppercase rounded-none hover:border-primary"
              >
                PREVIEW PAGE
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-gutter-lg py-gutter-sm bg-primary text-on-primary font-label text-label-sm uppercase rounded-none"
              >
                PUBLISH SERVICE
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
