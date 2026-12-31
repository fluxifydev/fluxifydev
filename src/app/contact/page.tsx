import type { Metadata } from "next";
import ContactPageForm from "@/components/ContactPageForm";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { readCmsDb } from "@/lib/cms-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact — FLUXIFYDEV Kinetic Typography Digital Agency",
  description:
    "Have a website project in mind? Contact FLUXIFYDEV for direct response within 24 hours.",
};

export default async function ContactPage() {
  const db = await readCmsDb();
  const { settings } = db;
  const cleanWa = settings.whatsapp.replace(/[^0-9]/g, "");

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <SiteHeader services={db.services} wordmark={settings.wordmark} />

      <main className="flex-1">
        {/* CONTACT HERO */}
        <section className="border-b border-border pt-gutter-xl md:pt-gutter-2xl pb-gutter-2xl md:pb-section">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-xl border-b border-border">
              <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                CONTACT
              </span>
              <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
                DIRECT RESPONSE WITHIN 24H
              </span>
            </div>

            <div className="pt-gutter-2xl">
              <h1 className="font-display text-display-xl-mobile md:text-display-xl text-on-surface uppercase leading-none text-balance">
                LET&apos;S TALK ABOUT <span className="text-primary">YOUR IDEA.</span>
              </h1>
              <p className="font-body text-body-lg text-on-surface-variant max-w-prose mt-gutter-xl text-pretty">
                Have a website project in mind? Tell us about it. We&apos;d love to hear from you.
              </p>
            </div>
          </div>
        </section>

        {/* CONTACT FORM + DETAILS */}
        <section className="border-b border-border py-gutter-2xl md:py-section bg-surface-container-low">
          <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-2xl">
              <ContactPageForm />

              <div className="lg:col-span-5 flex flex-col justify-between gap-gutter-xl lg:border-l border-border lg:pl-gutter-2xl">
                <div className="flex flex-col gap-gutter-lg">
                  <div>
                    <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest block mb-gutter-xs">
                      PHONE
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
                      EMAIL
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

                <div className="border-t border-border pt-gutter-lg">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest block mb-gutter-sm">
                    SOCIAL MEDIA
                  </span>
                  <div className="flex items-center gap-gutter-lg">
                    <a
                      href={`https://wa.me/${cleanWa}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-label text-label-sm text-primary uppercase hover:underline"
                    >
                      WhatsApp
                    </a>
                    <a
                      href={settings.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-label text-label-sm text-on-surface hover:text-primary uppercase"
                    >
                      Instagram
                    </a>
                    <a
                      href={settings.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-label text-label-sm text-on-surface hover:text-primary uppercase"
                    >
                      LinkedIn
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter
        services={db.services}
        settings={settings}
        copyright={db.content.footerCopyright}
      />
    </div>
  );
}
