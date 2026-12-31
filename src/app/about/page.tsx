import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { readCmsDb } from "@/lib/cms-store";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const db = await readCmsDb();
  return {
    title: `About Us — ${db.settings.siteTitle}`,
    description: db.settings.metaDescription,
  };
}

export default async function AboutPage() {
  const db = await readCmsDb();

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <SiteHeader services={db.services} wordmark={db.settings.wordmark} />

      <main className="flex-1">
        {/* ABOUT HERO */}
        <section className="border-b border-border pt-gutter-xl md:pt-gutter-2xl pb-gutter-2xl md:pb-section">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-xl border-b border-border">
              <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                ABOUT US
              </span>
              <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
                {db.settings.address.toUpperCase()}
              </span>
            </div>

            <div className="pt-gutter-2xl">
              <h1 className="font-display text-display-xl-mobile md:text-display-xl text-on-surface uppercase leading-none text-balance">
                WE ARE <span className="text-primary">FLUXIFYDEV.</span>
              </h1>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-end mt-gutter-2xl pt-gutter-xl border-t border-border">
                <div className="lg:col-span-7">
                  <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
                    A creative digital agency focused on helping businesses build a stronger online
                    presence.
                  </p>
                </div>
                <div className="lg:col-span-5 flex lg:justify-end">
                  <Link
                    href="/start-project"
                    className="inline-flex items-center gap-gutter-sm bg-primary text-on-primary px-gutter-xl py-gutter-md font-label text-label-lg uppercase tracking-wider hover:-translate-y-0.5 transition-transform"
                  >
                    <span>WORK WITH US</span>
                    <span className="material-symbols-outlined" aria-hidden="true">
                      arrow_outward
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* AGENCY INTRODUCTION, PURPOSE & APPROACH */}
        <section className="border-b border-border py-gutter-2xl md:py-section bg-surface-container-low">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-2xl">
              <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-border pb-gutter-xl lg:pb-0 lg:pr-gutter-xl">
                <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-sm">
                  01 / WHO WE ARE
                </span>
                <h2 className="font-headline text-headline-md text-on-surface uppercase mb-gutter-md">
                  AGENCY INTRODUCTION
                </h2>
                <p className="font-body text-body-md text-on-surface-variant text-pretty">
                  FLUXIFYDEV is a focused digital studio based in Kerala, India. We partner with
                  local businesses, startups, and growing brands to design and engineer modern
                  websites that attract real customers.
                </p>
              </div>
              <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-border pb-gutter-xl lg:pb-0 lg:pr-gutter-xl">
                <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-sm">
                  02 / OUR PURPOSE
                </span>
                <h2 className="font-headline text-headline-md text-on-surface uppercase mb-gutter-md">
                  WHY WE BUILD
                </h2>
                <p className="font-body text-body-md text-on-surface-variant text-pretty">
                  Too many businesses settle for slow, generic templates that fail to represent
                  their quality. Our purpose is to give ambitious businesses a sharp, fast, and
                  conversion-ready online presence.
                </p>
              </div>
              <div className="lg:col-span-4">
                <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-sm">
                  03 / OUR APPROACH
                </span>
                <h2 className="font-headline text-headline-md text-on-surface uppercase mb-gutter-md">
                  HOW WE WORK
                </h2>
                <p className="font-body text-body-md text-on-surface-variant text-pretty">
                  We keep our process direct and transparent: Discover, Design, Develop, and
                  Launch—delivering most business websites within 5–10 business days with ongoing
                  support after launch.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* COMPANY VALUES */}
        <section className="border-b border-border py-gutter-2xl md:py-section">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-xl">
              OUR VALUES
            </span>
            <div className="border-t border-border">
              {db.content.valuesItems.map((val) => (
                <div
                  key={val.title}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md py-gutter-xl border-b border-border items-baseline"
                >
                  <div className="lg:col-span-7">
                    <h3
                      className={`font-display text-headline-lg-mobile md:text-headline-lg uppercase ${
                        val.highlight ? "text-primary" : "text-on-surface"
                      }`}
                    >
                      {val.title}
                    </h3>
                  </div>
                  <div className="lg:col-span-5">
                    <p className="font-body text-body-md text-on-surface-variant">
                      {val.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* TEAM PREVIEW */}
        <section className="border-b border-border py-gutter-2xl md:py-section bg-surface-container-low">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg mb-gutter-2xl">
              <div>
                <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-sm">
                  THE COLLECTIVE
                </span>
                <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase">
                  THE PEOPLE BEHIND <span className="text-primary">THE PIXELS.</span>
                </h2>
              </div>
              <p className="font-body text-body-md text-on-surface-variant max-w-sm">
                Small team. Big output. Focused on quality, speed, and real business results.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-xl">
              {db.team.map((member) => (
                <article key={member.id} className="group border-t border-border pt-gutter-lg">
                  <div className="overflow-hidden border border-border bg-surface-container mb-gutter-md">
                    <img
                      src={member.photo}
                      alt={`${member.name} — ${member.role}`}
                      className="w-full aspect-[3/4] object-cover grayscale group-hover:grayscale-0 transition-all duration-text-reveal group-hover:scale-105"
                    />
                  </div>
                  <h3 className="font-display text-headline-md text-on-surface uppercase group-hover:text-primary transition-colors">
                    {member.name}
                  </h3>
                  <p className="font-label text-label-sm text-primary uppercase tracking-widest mt-gutter-xs">
                    {member.role}
                  </p>
                  <div className="flex flex-wrap items-center gap-gutter-md mt-gutter-md pt-gutter-sm border-t border-border">
                    {(member.links || []).map((lnk, lIdx) => {
                      const rawHref = (lnk.href || "").trim();
                      const safeHref =
                        !rawHref ||
                        /^(https?:\/\/|mailto:|tel:|#|\/)/i.test(rawHref)
                          ? rawHref || "#"
                          : `https://${rawHref}`;
                      const isExt = /^https?:\/\//i.test(safeHref);
                      return (
                        <a
                          key={`${lnk.label}-${lIdx}`}
                          href={safeHref}
                          target={isExt ? "_blank" : undefined}
                          rel={isExt ? "noopener noreferrer" : undefined}
                          className="font-label text-label-sm text-on-surface-variant hover:text-primary uppercase"
                        >
                          {lnk.label}
                        </a>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="border-b border-border py-gutter-2xl md:py-section">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin flex flex-col items-start gap-gutter-xl">
            <h2 className="font-display text-display-lg-mobile md:text-display-xl text-on-surface uppercase leading-none text-balance">
              READY TO BUILD YOUR <span className="text-primary">ONLINE PRESENCE?</span>
            </h2>
            <Link
              href="/start-project"
              className="inline-flex items-center gap-gutter-sm bg-primary text-on-primary px-gutter-2xl py-gutter-lg font-label text-label-lg uppercase tracking-wider hover:-translate-y-0.5 transition-transform"
            >
              <span>START A PROJECT</span>
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_outward
              </span>
            </Link>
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
