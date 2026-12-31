import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { readCmsDb } from "@/lib/cms-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Services — FLUXIFYDEV Kinetic Typography Digital Agency",
  description:
    "Explore web design, frontend development, responsive design, and SEO optimization capabilities from FLUXIFYDEV.",
};

export default async function ServicesOverviewPage() {
  const db = await readCmsDb();
  const published = db.services
    .filter((s) => s.isPublished)
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <SiteHeader services={db.services} wordmark={db.settings.wordmark} />

      <main className="flex-1">
        {/* SERVICES HERO */}
        <section className="border-b border-border pt-gutter-xl md:pt-gutter-2xl pb-gutter-2xl md:pb-section">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-xl border-b border-border">
              <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                WHAT WE DO / OUR SERVICES
              </span>
              <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest tabular-nums">
                {String(published.length).padStart(2, "0")} PUBLISHED SERVICES
              </span>
            </div>

            <div className="pt-gutter-2xl">
              <h1 className="hero-reveal-slide font-display text-display-xl-mobile md:text-display-xl text-on-surface uppercase leading-none text-balance">
                WE TURN BUSINESS IDEAS INTO{" "}
                <span className="text-primary">DIGITAL EXPERIENCES.</span>
              </h1>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-end mt-gutter-2xl pt-gutter-xl border-t border-border">
                <div className="lg:col-span-7">
                  <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
                    From beautiful websites to powerful digital experiences, we provide the tools
                    your business needs to grow online.
                  </p>
                </div>
                <div className="lg:col-span-5 flex lg:justify-end">
                  <Link
                    href="/start-project"
                    className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-xl py-gutter-md rounded-none font-label text-label-lg uppercase tracking-wider hover:-translate-y-0.5 transition-transform duration-state-change"
                  >
                    <span>START A PROJECT</span>
                    <span className="material-symbols-outlined" aria-hidden="true">
                      arrow_outward
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* DYNAMIC SERVICES LIST */}
        <section className="border-b border-border py-gutter-2xl md:py-section bg-surface-container-low">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md mb-gutter-2xl">
              <div>
                <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-sm">
                  DYNAMIC SERVICE CATALOG
                </span>
                <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase">
                  CAPABILITIES<span className="text-primary">.</span>
                </h2>
              </div>
              <p className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
                SYNCED WITH FLUXIFYDEV CMS
              </p>
            </div>

            <div className="border-t border-border divide-y divide-border">
              {published.length === 0 ? (
                <div className="py-gutter-2xl text-center text-on-surface-variant font-body text-body-lg">
                  No published services available right now.
                </div>
              ) : (
                published.map((s, idx) => {
                  const num = s.serviceNumber || String(idx + 1).padStart(2, "0");
                  return (
                    <article
                      key={s.id}
                      className="group py-gutter-2xl transition-colors duration-row-shift hover:bg-surface-container px-gutter-sm md:px-gutter-lg"
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
                        <div className="lg:col-span-2 flex items-center gap-gutter-md">
                          <span className="font-numeral text-display-lg-mobile md:text-display-lg text-secondary-typography group-hover:text-primary transition-colors tabular-nums">
                            {num}
                          </span>
                          <span className="w-12 h-12 bg-surface border border-border flex items-center justify-center text-primary">
                            <span className="material-symbols-outlined" aria-hidden="true">
                              {s.icon || "layers"}
                            </span>
                          </span>
                        </div>
                        <div className="lg:col-span-4">
                          <h3 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase group-hover:translate-x-2 transition-transform duration-row-shift">
                            {s.name}
                          </h3>
                        </div>
                        <div className="lg:col-span-4">
                          <p className="font-body text-body-md text-on-surface-variant group-hover:text-on-surface transition-colors text-pretty">
                            {s.shortDescription}
                          </p>
                        </div>
                        <div className="lg:col-span-2 flex lg:justify-end">
                          <Link
                            href={`/services/${encodeURIComponent(s.slug)}`}
                            className="inline-flex items-center gap-gutter-xs bg-surface text-on-surface border border-border px-gutter-lg py-gutter-sm font-label text-label-sm uppercase tracking-wider group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary transition-colors"
                          >
                            <span>Explore Service</span>
                            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                              arrow_outward
                            </span>
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* BOTTOM CTA */}
        <section className="border-b border-border pt-gutter-2xl md:pt-section pb-0">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin pb-gutter-2xl md:pb-section flex flex-col items-start gap-gutter-xl">
            <span className="font-label text-label-sm text-primary uppercase tracking-widest">
              READY TO MOVE?
            </span>
            <h2 className="font-display text-display-lg-mobile md:text-display-xl text-on-surface uppercase leading-none text-balance">
              LET&apos;S BUILD <span className="text-primary">SOMETHING GREAT.</span>
            </h2>
            <Link
              href="/start-project"
              className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-2xl py-gutter-lg rounded-none font-label text-label-lg uppercase tracking-wider transition-transform duration-state-change hover:-translate-y-0.5"
            >
              <span>START A PROJECT</span>
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_outward
              </span>
            </Link>
          </div>

          <div className="marquee-wrap border-t border-border bg-primary text-on-primary py-gutter-md overflow-hidden">
            <div className="animate-marquee-left items-center gap-gutter-2xl">
              {[0, 1].map((i) => (
                <span
                  key={i}
                  className="font-display text-headline-md uppercase whitespace-nowrap"
                >
                  {published.map((s) => s.name.toUpperCase()).join(" • ")} •
                </span>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter
        services={db.services}
        settings={db.settings}
        copyright={db.content.footerCopyright}
      />
    </div>
  );
}
