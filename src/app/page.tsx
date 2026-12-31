import type { Metadata } from "next";
import Link from "next/link";
import HomeContactForm from "@/components/HomeContactForm";
import { KineticRevealObserver, SplitKineticWord } from "@/components/KineticMotion";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { readCmsDb } from "@/lib/cms-store";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const db = await readCmsDb();
  return {
    title: db.settings.siteTitle,
    description: db.settings.metaDescription,
  };
}

export default async function HomePage() {
  const db = await readCmsDb();
  const { content, settings } = db;

  const publishedServices = db.services
    .filter((s) => s.isPublished)
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  const publishedProjects = db.projects
    .filter((p) => p.status === "Published")
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const techRow1 = db.technologies.filter((t) => t.row !== 2);
  const techRow2 = db.technologies.filter((t) => t.row === 2);
  const cleanWa = settings.whatsapp.replace(/[^0-9]/g, "");

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <KineticRevealObserver />
      <SiteHeader services={db.services} wordmark={settings.wordmark} />

      <main className="flex-1">
        {/* HERO SECTION — TYPOGRAPHY AS THE MAIN ARTWORK */}
        <section id="home" className="border-b border-border pt-gutter-xl md:pt-gutter-2xl pb-0">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-xl border-b border-border">
              <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                {content.heroEyebrow}
              </span>
              <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest tabular-nums">
                {content.heroBadge}
              </span>
            </div>

            <div className="py-gutter-2xl md:py-section">
              <h1 className="uppercase select-none">
                <span className="block overflow-hidden">
                  <span className="hero-reveal-horiz block font-headline text-headline-lg-mobile md:text-display-lg text-on-surface tracking-tight">
                    {content.heroHeadlineLine1}
                  </span>
                </span>
                <span className="block overflow-hidden my-gutter-xs md:my-gutter-sm">
                  <span className="block font-display text-display-xl-mobile md:text-display-xl text-primary leading-none">
                    <SplitKineticWord text={content.heroHeadlineLine2} />
                  </span>
                </span>
                <span className="block overflow-hidden">
                  <span className="hero-reveal-slide block font-subhead text-headline-lg-mobile md:text-headline-lg text-on-surface-variant tracking-tight">
                    {content.heroHeadlineLine3}
                  </span>
                </span>
                <span className="block overflow-hidden mt-gutter-xs md:mt-gutter-sm">
                  <span className="hero-reveal-expand block font-display text-display-xl-mobile md:text-display-xl text-on-surface leading-none">
                    {content.heroHeadlineLine4}
                    <span className="text-primary">.</span>
                  </span>
                </span>
              </h1>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-end mt-gutter-2xl pt-gutter-xl border-t border-border">
                <div className="lg:col-span-6">
                  <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
                    {content.heroDescription}
                  </p>
                </div>
                <div className="lg:col-span-6 flex flex-wrap items-center lg:justify-end gap-gutter-md">
                  <Link
                    href="/start-project"
                    className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-xl py-gutter-md rounded-none font-label text-label-lg uppercase tracking-wider transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
                  >
                    <span>{content.heroPrimaryCta}</span>
                  </Link>
                  <Link
                    href="/services"
                    className="inline-flex items-center justify-center gap-gutter-sm bg-surface text-on-surface border border-border px-gutter-xl py-gutter-md rounded-none font-label text-label-lg uppercase tracking-wider transition-colors duration-state-change ease-state-change hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
                  >
                    <span>{content.heroSecondaryCta}</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="marquee-wrap border-t border-border bg-surface-container-low py-gutter-md overflow-hidden">
            <div className="animate-marquee-left items-center gap-gutter-xl">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className="font-display text-headline-md text-on-surface uppercase whitespace-nowrap"
                >
                  DESIGN <span className="text-primary">•</span> DEVELOP{" "}
                  <span className="text-primary">•</span> INNOVATE{" "}
                  <span className="text-primary">•</span> GROW{" "}
                  <span className="text-primary">•</span> REPEAT{" "}
                  <span className="text-primary">•</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* SERVICES — TYPOGRAPHIC INTERACTION */}
        <section id="services" className="border-b border-border py-gutter-2xl md:py-section">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg mb-gutter-2xl">
              <div>
                <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-sm">
                  CAPABILITIES
                </span>
                <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase kinetic-reveal">
                  {content.servicesHeading}
                  <span className="text-primary">.</span>
                </h2>
              </div>
              <div className="flex flex-col items-start md:items-end gap-gutter-sm">
                <p className="font-body text-body-md text-on-surface-variant max-w-sm md:text-right">
                  {content.servicesSummary}
                </p>
                <Link
                  href="/services"
                  className="inline-flex items-center gap-gutter-xs font-label text-label-sm uppercase text-primary hover:underline tracking-widest"
                >
                  <span>VIEW ALL SERVICES</span>
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    arrow_outward
                  </span>
                </Link>
              </div>
            </div>

            <div className="border-t border-border">
              {publishedServices.map((svc, idx) => (
                <Link
                  key={svc.id}
                  href={`/services/${encodeURIComponent(svc.slug)}`}
                  className="group block border-b border-border py-gutter-xl md:py-gutter-2xl transition-colors duration-row-shift hover:bg-surface-container-low px-gutter-sm md:px-gutter-lg"
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-center">
                    <div className="md:col-span-2 flex items-center gap-gutter-sm">
                      <span className="font-numeral text-numeral-xl-mobile md:text-numeral-xl text-secondary-typography group-hover:text-primary transition-colors duration-row-shift tabular-nums">
                        {svc.serviceNumber || String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="font-label text-label-sm text-on-surface-variant uppercase">
                        /
                      </span>
                    </div>
                    <div className="md:col-span-5">
                      <h3 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase transition-transform duration-row-shift ease-row-shift group-hover:translate-x-3">
                        {svc.name}
                      </h3>
                    </div>
                    <div className="md:col-span-4">
                      <p className="font-body text-body-md text-on-surface-variant group-hover:text-on-surface transition-colors duration-row-shift">
                        {svc.shortDescription}
                      </p>
                    </div>
                    <div className="md:col-span-1 flex items-center justify-end gap-gutter-xs">
                      <span className="font-label text-label-sm uppercase text-primary opacity-0 group-hover:opacity-100 transition-opacity hidden xl:inline">
                        Explore Service
                      </span>
                      <span
                        className="material-symbols-outlined text-headline-md text-on-surface-variant opacity-40 group-hover:opacity-100 group-hover:text-primary group-hover:translate-x-1 group-hover:-translate-y-1 transition-all duration-row-shift"
                        aria-hidden="true"
                      >
                        arrow_outward
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* WHY FLUXIFYDEV */}
        <section className="border-b border-border py-gutter-2xl md:py-section bg-surface-container-low">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <div className="mb-gutter-2xl">
              <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-md">
                WHY FLUXIFYDEV
              </span>
              <h2 className="font-display text-display-lg-mobile md:text-display-xl text-on-surface uppercase leading-none text-balance kinetic-reveal">
                YOUR BUSINESS DESERVES{" "}
                <span className="text-primary">MORE THAN JUST</span> A WEBSITE.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl pt-gutter-xl border-t border-border">
              {content.whyUsItems.map((item, idx) => (
                <div
                  key={item.number}
                  className={`lg:col-span-4 ${
                    idx < content.whyUsItems.length - 1
                      ? "border-b lg:border-b-0 lg:border-r border-border pb-gutter-xl lg:pb-0 lg:pr-gutter-xl"
                      : ""
                  } kinetic-reveal`}
                >
                  <span className="font-numeral text-numeral-xl-mobile md:text-numeral-xl text-primary block mb-gutter-sm tabular-nums">
                    {item.number}
                  </span>
                  <h3 className="font-headline text-subhead-lg text-on-surface uppercase mb-gutter-sm">
                    {item.title}
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant text-pretty">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* TECHNOLOGY SECTION */}
        <section className="border-b border-border py-gutter-2xl md:py-section overflow-hidden">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin mb-gutter-2xl">
            <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-sm">
              TECH STACK
            </span>
            <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase kinetic-reveal">
              POWERED BY THE RIGHT <span className="text-primary">TECHNOLOGY.</span>
            </h2>
          </div>

          <div className="marquee-wrap border-y border-border py-gutter-lg overflow-hidden">
            <div className="animate-marquee-left items-baseline gap-gutter-2xl">
              {[0, 1].map((dup) =>
                techRow1.map((t) => {
                  const fontCls =
                    t.fontType === "headline"
                      ? "font-headline"
                      : t.fontType === "display"
                      ? "font-display"
                      : t.accent
                      ? "font-display"
                      : "font-headline";
                  return (
                    <div
                      key={`r1-${dup}-${t.id}`}
                      className="flex items-baseline gap-gutter-sm whitespace-nowrap"
                    >
                      <span
                        className={`text-display-lg-mobile md:text-display-lg hover:text-primary transition-colors ${fontCls} ${
                          t.accent ? "text-on-surface" : "text-on-surface-variant"
                        }`}
                      >
                        {t.name}
                      </span>
                      <span
                        className={`font-label text-label-sm uppercase ${
                          t.accent ? "text-primary" : "text-on-surface-variant"
                        }`}
                      >
                        {t.category}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="marquee-wrap border-b border-border py-gutter-lg overflow-hidden bg-surface-container-low">
            <div className="animate-marquee-right items-baseline gap-gutter-2xl">
              {[0, 1].map((dup) =>
                techRow2.map((t, i) => {
                  const fontCls =
                    t.fontType === "headline"
                      ? "font-headline"
                      : t.fontType === "display"
                      ? "font-display"
                      : i === 0
                      ? "font-display"
                      : t.accent
                      ? "font-headline"
                      : "font-display";
                  return (
                    <div
                      key={`r2-${dup}-${t.id}`}
                      className="flex items-baseline gap-gutter-sm whitespace-nowrap"
                    >
                      <span
                        className={`text-display-lg-mobile md:text-display-lg transition-colors ${fontCls} ${
                          i === 0
                            ? "text-primary"
                            : t.accent
                            ? "text-on-surface hover:text-primary"
                            : "text-on-surface-variant hover:text-primary"
                        }`}
                      >
                        {t.name}
                      </span>
                      <span
                        className={`font-label text-label-sm uppercase ${
                          t.accent && i > 0 ? "text-primary" : "text-on-surface-variant"
                        }`}
                      >
                        {t.category}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* PROJECT PORTFOLIO */}
        <section id="projects" className="border-b border-border py-gutter-2xl md:py-section">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg mb-gutter-2xl">
              <div>
                <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-sm">
                  PORTFOLIO
                </span>
                <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase kinetic-reveal">
                  SELECTED WORK<span className="text-primary">.</span>
                </h2>
              </div>
              <span className="font-numeral text-headline-md text-secondary-typography tabular-nums">
                {String(publishedProjects.length).padStart(2, "0")} CASE STUDIES
              </span>
            </div>

            <div className="flex flex-col gap-gutter-2xl">
              {publishedProjects.map((project, idx) => {
                const isReversed = idx % 2 === 1;
                const rawUrl = (project.url || "").trim();
                const projectHref = rawUrl
                  ? /^(https?:\/\/|\/|#)/i.test(rawUrl)
                    ? rawUrl
                    : `https://${rawUrl}`
                  : "#projects";
                const opensExternal = Boolean(rawUrl && !projectHref.startsWith("#"));
                return (
                  <article
                    key={project.id}
                    className="group border-t border-border pt-gutter-xl kinetic-reveal"
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
                      <div
                        className={`lg:col-span-5 flex flex-col gap-gutter-md ${
                          isReversed ? "lg:order-2 order-1" : ""
                        }`}
                      >
                        <div className="flex items-center gap-gutter-md">
                          <span className="font-numeral text-numeral-xl-mobile md:text-numeral-xl text-primary tabular-nums">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="font-label text-label-sm text-on-surface-variant uppercase border border-border px-gutter-sm py-gutter-xs">
                            {project.category}
                          </span>
                        </div>
                        <h3 className="font-display text-headline-lg-mobile md:text-display-lg text-on-surface uppercase group-hover:text-primary transition-colors duration-row-shift">
                          {project.title}
                        </h3>
                        <p className="font-body text-body-md text-on-surface-variant max-w-prose">
                          {project.description}
                        </p>
                        <div className="pt-gutter-sm flex flex-wrap items-center gap-gutter-lg">
                          <a
                            href={projectHref}
                            target={opensExternal ? "_blank" : undefined}
                            rel={opensExternal ? "noopener noreferrer" : undefined}
                            className="inline-flex items-center gap-gutter-sm font-label text-label-lg uppercase text-on-surface group-hover:text-primary transition-colors"
                          >
                            <span>View Project</span>
                            <span
                              className="material-symbols-outlined transition-transform duration-row-shift group-hover:translate-x-1 group-hover:-translate-y-1"
                              aria-hidden="true"
                            >
                              arrow_outward
                            </span>
                          </a>
                          <span className="font-label text-label-sm text-secondary-typography uppercase">
                            {project.tech}
                          </span>
                        </div>
                      </div>

                      <div
                        className={`lg:col-span-7 overflow-hidden border border-border bg-surface-container ${
                          isReversed ? "lg:order-1 order-2" : ""
                        }`}
                      >
                        <img
                          src={project.thumb}
                          alt={`${project.title} preview`}
                          className="w-full aspect-video object-cover transition-transform duration-text-reveal group-hover:scale-105"
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* PROCESS SECTION */}
        <section
          id="process"
          className="border-b border-border py-gutter-2xl md:py-section bg-surface-container-low"
        >
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <div className="mb-gutter-2xl">
              <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-sm">
                WORKFLOW
              </span>
              <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase kinetic-reveal">
                FROM IDEA TO <span className="text-primary">ONLINE.</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-l border-border">
              {content.processSteps.map((step) => (
                <div
                  key={step.number}
                  className="border-r border-b border-border p-gutter-xl flex flex-col justify-between gap-gutter-xl kinetic-reveal hover:bg-surface-container transition-colors"
                >
                  <span className="font-numeral text-numeral-xl-mobile md:text-display-xl text-primary leading-none tabular-nums">
                    {step.number}
                  </span>
                  <div>
                    <h3 className="font-headline text-headline-md text-on-surface uppercase mb-gutter-sm">
                      {step.title}
                    </h3>
                    <p className="font-body text-body-md text-on-surface-variant">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* TEAM SECTION */}
        <section id="team" className="border-b border-border py-gutter-2xl md:py-section">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg mb-gutter-2xl">
              <div>
                <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-sm">
                  THE COLLECTIVE
                </span>
                <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase kinetic-reveal">
                  THE PEOPLE BEHIND <span className="text-primary">THE PIXELS.</span>
                </h2>
              </div>
              <p className="font-body text-body-md text-on-surface-variant max-w-sm">
                Small team. Big output. Focused on quality, speed, and real business results.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-xl">
              {db.team.map((member) => (
                <article
                  key={member.id}
                  className="group border-t border-border pt-gutter-lg kinetic-reveal"
                >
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

        {/* OUR VALUES */}
        <section className="border-b border-border py-gutter-2xl md:py-section bg-surface-container-low">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-xl">
              OUR VALUES
            </span>

            <div className="border-t border-border">
              {content.valuesItems.map((val) => (
                <div
                  key={val.title}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md py-gutter-xl border-b border-border items-baseline kinetic-reveal"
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

        {/* FAQ */}
        <section id="faq" className="border-b border-border py-gutter-2xl md:py-section">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-2xl">
              <div className="lg:col-span-5">
                <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-sm">
                  FAQ
                </span>
                <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase text-balance kinetic-reveal">
                  GOOD QUESTIONS. <span className="text-primary">CLEAR ANSWERS.</span>
                </h2>
              </div>

              <div className="lg:col-span-7">
                <div className="border-t border-border">
                  {db.faqs.map((faq, idx) => (
                    <details
                      key={faq.id}
                      className="group border-b border-border"
                      open={idx === 0}
                    >
                      <summary className="flex items-center justify-between gap-gutter-lg py-gutter-lg cursor-pointer list-none text-on-surface hover:text-primary transition-colors duration-state-change">
                        <span className="font-subhead text-subhead-lg">{faq.q}</span>
                        <span
                          className="material-symbols-outlined text-primary transition-transform duration-accordion-expand ease-accordion-expand group-open:rotate-45"
                          aria-hidden="true"
                        >
                          add
                        </span>
                      </summary>
                      <div className="pb-gutter-lg pr-gutter-2xl">
                        <p className="font-body text-body-md text-on-surface-variant max-w-prose">
                          {faq.a}
                        </p>
                      </div>
                    </details>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CONTACT SECTION */}
        <section
          id="contact"
          className="border-b border-border py-gutter-2xl md:py-section bg-surface-container-low"
        >
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <div className="mb-gutter-2xl">
              <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-sm">
                START A PROJECT
              </span>
              <h2 className="font-display text-display-lg-mobile md:text-display-xl text-on-surface uppercase leading-none kinetic-reveal">
                LET&apos;S MAKE SOMETHING <span className="text-primary">HAPPEN.</span>
              </h2>
              <p className="font-body text-body-lg text-on-surface-variant mt-gutter-md max-w-prose">
                Have a business idea? Let&apos;s turn it into a powerful online experience.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-2xl pt-gutter-xl border-t border-border">
              <HomeContactForm />

              <div className="lg:col-span-5 flex flex-col justify-between gap-gutter-xl lg:border-l border-border lg:pl-gutter-2xl">
                <div className="flex flex-col gap-gutter-lg">
                  <div>
                    <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest block mb-gutter-xs">
                      CALL US
                    </span>
                    <a
                      href={`tel:${settings.phone.replace(/\s+/g, "")}`}
                      className="font-headline text-subhead-lg text-on-surface hover:text-primary transition-colors tabular-nums"
                    >
                      {settings.phone}
                    </a>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest block mb-gutter-xs">
                      WHATSAPP
                    </span>
                    <a
                      href={`https://wa.me/${cleanWa}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-headline text-subhead-lg text-primary hover:underline tabular-nums"
                    >
                      {settings.whatsapp}
                    </a>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest block mb-gutter-xs">
                      EMAIL US
                    </span>
                    <a
                      href={`mailto:${settings.contactEmail}`}
                      className="font-headline text-subhead-lg text-on-surface hover:text-primary transition-colors break-all"
                    >
                      {settings.contactEmail}
                    </a>
                  </div>
                </div>

                <div className="border-t border-border pt-gutter-lg">
                  <span className="font-label text-label-sm text-primary uppercase tracking-widest block mb-gutter-sm">
                    BUSINESS HOURS
                  </span>
                  <div className="flex flex-col gap-gutter-xs font-body text-body-md text-on-surface-variant">
                    <div className="flex justify-between gap-gutter-md">
                      <span>Monday – Friday</span>
                      <span className="text-on-surface tabular-nums">
                        {settings.businessHoursWeekday}
                      </span>
                    </div>
                    <div className="flex justify-between gap-gutter-md">
                      <span>Saturday</span>
                      <span className="text-on-surface tabular-nums">
                        {settings.businessHoursSaturday}
                      </span>
                    </div>
                    <div className="flex justify-between gap-gutter-md">
                      <span>Sunday</span>
                      <span className="text-on-surface-variant">
                        {settings.businessHoursSunday}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="border-b border-border pt-gutter-2xl md:pt-section pb-0">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin pb-gutter-2xl md:pb-section flex flex-col items-start gap-gutter-xl">
            <h2 className="font-display text-display-lg-mobile md:text-display-xl text-on-surface uppercase leading-none text-balance kinetic-reveal">
              YOUR NEXT BIG MOVE <span className="text-primary">STARTS ONLINE.</span>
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
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className="font-display text-headline-md uppercase whitespace-nowrap"
                >
                  FLUXIFYDEV — DESIGNING DIGITAL EXPERIENCES.
                </span>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter
        services={db.services}
        settings={settings}
        copyright={content.footerCopyright}
      />
    </div>
  );
}
