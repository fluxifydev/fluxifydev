import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { readCmsDb } from "@/lib/cms-store";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const db = await readCmsDb();
  const svc = db.services.find((s) => s.slug === slug);
  if (!svc) {
    return { title: "Service Unavailable — FLUXIFYDEV" };
  }
  return {
    title: svc.seoTitle || `${svc.name} — FLUXIFYDEV`,
    description: svc.metaDescription || svc.shortDescription,
  };
}

export default async function ServiceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { slug } = await params;
  const { preview } = await searchParams;
  const isPreview = preview === "1";

  const db = await readCmsDb();
  const currentService = db.services.find((s) => s.slug === slug);
  const published = db.services
    .filter((s) => s.isPublished)
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  const isVisible = Boolean(currentService && (currentService.isPublished || isPreview));

  const relatedList = currentService
    ? published.filter((s) => s.slug !== currentService.slug).slice(0, 3)
    : [];

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <SiteHeader services={db.services} wordmark={db.settings.wordmark} />

      {isPreview && (
        <div className="bg-primary text-on-primary px-gutter-md py-gutter-xs text-center font-label text-label-sm uppercase tracking-widest">
          CMS PREVIEW MODE — VIEWING DRAFT / UNPUBLISHED SERVICE TEMPLATE
        </div>
      )}

      <main className="flex-1">
        {!isVisible || !currentService ? (
          <section className="py-gutter-2xl md:py-section border-b border-border">
            <div className="max-w-4xl mx-auto px-gutter-md md:px-page-margin text-center flex flex-col items-center gap-gutter-lg">
              <span className="font-numeral text-display-xl text-primary">404</span>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase">
                SERVICE PAGE UNAVAILABLE
              </h1>
              <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
                This service is either unpublished or does not exist. Explore our active
                capabilities below.
              </p>
              <Link
                href="/services"
                className="inline-flex items-center gap-gutter-sm bg-primary text-on-primary px-gutter-xl py-gutter-md font-label text-label-lg uppercase"
              >
                <span>VIEW ALL SERVICES</span>
                <span className="material-symbols-outlined" aria-hidden="true">
                  arrow_outward
                </span>
              </Link>
            </div>
          </section>
        ) : (
          <div>
            {/* 1. SERVICE HERO */}
            <section className="border-b border-border pt-gutter-xl md:pt-gutter-2xl pb-gutter-2xl md:pb-section">
              <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
                <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-xl border-b border-border">
                  <nav
                    aria-label="Breadcrumb"
                    className="flex items-center gap-gutter-sm font-label text-label-sm uppercase tracking-widest"
                  >
                    <Link href="/" className="text-on-surface-variant hover:text-primary">
                      Home
                    </Link>
                    <span className="text-border">/</span>
                    <Link href="/services" className="text-on-surface-variant hover:text-primary">
                      Services
                    </Link>
                    <span className="text-border">/</span>
                    <span className="text-primary">{currentService.name}</span>
                  </nav>
                  <span className="font-numeral text-headline-md text-secondary-typography tabular-nums">
                    SERVICE {currentService.serviceNumber || "01"}
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-2xl items-center pt-gutter-2xl">
                  <div className="lg:col-span-7 flex flex-col gap-gutter-xl">
                    <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                      {currentService.name.toUpperCase()}
                    </span>
                    <h1 className="font-display text-display-lg-mobile md:text-display-xl text-on-surface uppercase leading-none text-balance">
                      {currentService.heroHeadline}
                    </h1>
                    <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
                      {currentService.heroDescription}
                    </p>
                    <div className="flex flex-wrap items-center gap-gutter-md">
                      <Link
                        href={
                          currentService.heroCtaDestination?.startsWith("/")
                            ? currentService.heroCtaDestination
                            : "/start-project"
                        }
                        className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-xl py-gutter-md rounded-none font-label text-label-lg uppercase tracking-wider hover:-translate-y-0.5 transition-transform duration-state-change"
                      >
                        <span>{currentService.heroCtaText || "START A PROJECT"}</span>
                        <span className="material-symbols-outlined" aria-hidden="true">
                          arrow_outward
                        </span>
                      </Link>
                      <Link
                        href="/services"
                        className="inline-flex items-center justify-center gap-gutter-sm bg-surface text-on-surface border border-border px-gutter-xl py-gutter-md rounded-none font-label text-label-lg uppercase tracking-wider hover:border-primary hover:text-primary transition-colors"
                      >
                        <span>ALL SERVICES</span>
                      </Link>
                    </div>
                  </div>

                  <div className="lg:col-span-5">
                    <div className="border border-border bg-surface-container overflow-hidden">
                      <img
                        src={currentService.heroImage || "/images/project_marketplace_choice.png"}
                        alt={currentService.name}
                        className="w-full aspect-video object-cover"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. SERVICE INTRODUCTION */}
            <section className="border-b border-border py-gutter-2xl md:py-section bg-surface-container-low">
              <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-2xl items-center">
                  <div className="lg:col-span-6 flex flex-col gap-gutter-md">
                    <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                      OVERVIEW
                    </span>
                    <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase">
                      {currentService.introductionHeading}
                    </h2>
                    <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
                      {currentService.introductionDescription}
                    </p>
                  </div>
                  <div className="lg:col-span-6">
                    <div className="border border-border bg-surface-container p-gutter-lg">
                      <img
                        src={
                          currentService.introductionImage || "/images/project_coffee_house.png"
                        }
                        alt={`${currentService.name} overview`}
                        className="w-full aspect-video object-cover"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. WHAT WE OFFER */}
            <section className="border-b border-border py-gutter-2xl md:py-section">
              <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
                <div className="mb-gutter-2xl">
                  <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-sm">
                    WHAT WE OFFER
                  </span>
                  <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase">
                    CORE DELIVERABLES<span className="text-primary">.</span>
                  </h2>
                </div>

                <div className="border-t border-border divide-y divide-border">
                  {currentService.features.map((f, idx) => (
                    <div
                      key={`${f.title}-${idx}`}
                      className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md py-gutter-xl items-baseline"
                    >
                      <div className="md:col-span-2">
                        <span className="font-numeral text-numeral-xl-mobile md:text-numeral-xl text-primary tabular-nums">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <div className="md:col-span-5">
                        <h3 className="font-headline text-headline-md text-on-surface uppercase">
                          {f.title}
                        </h3>
                      </div>
                      <div className="md:col-span-5">
                        <p className="font-body text-body-md text-on-surface-variant text-pretty">
                          {f.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 4. WHY CHOOSE THIS SERVICE */}
            <section className="border-b border-border py-gutter-2xl md:py-section bg-surface-container-low">
              <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-2xl">
                  <div className="lg:col-span-5">
                    <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-sm">
                      WHY CHOOSE THIS SERVICE
                    </span>
                    <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase text-balance">
                      BUILT FOR REAL{" "}
                      <span className="text-primary">BUSINESS RESULTS.</span>
                    </h2>
                  </div>
                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">
                    {[
                      {
                        num: "01",
                        title: "Conversion-Driven Structure",
                        desc: "Every layout decision guides visitors toward clear inquiries and measurable action.",
                      },
                      {
                        num: "02",
                        title: "5–10 Day Launch Cadence",
                        desc: "Focused execution without agency bloat so your new site goes live fast.",
                      },
                      {
                        num: "03",
                        title: "Direct Studio Access",
                        desc: "Work directly with the designers and engineers building your digital product.",
                      },
                      {
                        num: "04",
                        title: "Ongoing Post-Launch Care",
                        desc: "Continuous support via WhatsApp and email to keep your platform performing.",
                      },
                    ].map((b) => (
                      <div
                        key={b.num}
                        className="bg-surface border border-border p-gutter-xl flex flex-col gap-gutter-sm"
                      >
                        <span className="font-numeral text-headline-md text-primary tabular-nums">
                          {b.num}
                        </span>
                        <h3 className="font-headline text-subhead-lg text-on-surface uppercase">
                          {b.title}
                        </h3>
                        <p className="font-body text-body-md text-on-surface-variant">
                          {b.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* 5. CUSTOM CMS CONTENT SECTIONS */}
            {currentService.contentSections
              .filter((sec) => sec.enabled !== false)
              .map((sec) => (
                <section key={sec.id} className="border-b border-border py-gutter-2xl md:py-section">
                  <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-2xl items-center">
                    <div className="lg:col-span-7 flex flex-col gap-gutter-md">
                      <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                        FEATURED SECTION
                      </span>
                      <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase">
                        {sec.heading}
                      </h2>
                      <p className="font-body text-body-lg text-on-surface-variant text-pretty">
                        {sec.body}
                      </p>
                    </div>
                    {sec.image && (
                      <div className="lg:col-span-5">
                        <img
                          src={sec.image}
                          alt={sec.heading}
                          className="w-full aspect-video object-cover border border-border"
                        />
                      </div>
                    )}
                  </div>
                </section>
              ))}

            {/* 6. RELATED SERVICES */}
            <section className="border-b border-border py-gutter-2xl md:py-section">
              <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md mb-gutter-2xl">
                  <div>
                    <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-sm">
                      KEEP EXPLORING
                    </span>
                    <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase">
                      RELATED SERVICES<span className="text-primary">.</span>
                    </h2>
                  </div>
                  <Link
                    href="/services"
                    className="font-label text-label-sm text-primary uppercase hover:underline"
                  >
                    VIEW ALL SERVICES
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
                  {relatedList.map((rel) => (
                    <Link
                      key={rel.id}
                      href={`/services/${encodeURIComponent(rel.slug)}`}
                      className="group bg-surface-container border border-border p-gutter-xl flex flex-col justify-between gap-gutter-lg hover:border-primary transition-colors"
                    >
                      <div>
                        <span className="font-numeral text-headline-md text-primary tabular-nums block mb-gutter-sm">
                          {rel.serviceNumber || "01"}
                        </span>
                        <h3 className="font-headline text-subhead-lg text-on-surface uppercase group-hover:text-primary transition-colors">
                          {rel.name}
                        </h3>
                        <p className="font-body text-body-md text-on-surface-variant mt-gutter-sm text-pretty">
                          {rel.shortDescription}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm uppercase text-primary">
                        <span>Explore Service</span>
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          arrow_outward
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </section>

            {/* 7. FINAL CTA */}
            <section className="border-b border-border pt-gutter-2xl md:pt-section pb-0">
              <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin pb-gutter-2xl md:pb-section flex flex-col items-start gap-gutter-xl">
                <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                  NEXT STEP
                </span>
                <h2 className="font-display text-display-lg-mobile md:text-display-xl text-on-surface uppercase leading-none text-balance">
                  READY TO GET <span className="text-primary">STARTED?</span>
                </h2>
                <Link
                  href="/start-project"
                  className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-2xl py-gutter-lg rounded-none font-label text-label-lg uppercase tracking-wider hover:-translate-y-0.5 transition-transform duration-state-change"
                >
                  <span>DISCUSS YOUR PROJECT</span>
                  <span className="material-symbols-outlined" aria-hidden="true">
                    arrow_outward
                  </span>
                </Link>
              </div>
            </section>
          </div>
        )}
      </main>

      <SiteFooter
        services={db.services}
        settings={db.settings}
        copyright={db.content.footerCopyright}
      />
    </div>
  );
}
