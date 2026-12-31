import Link from "next/link";
import type { CmsService, WebsiteSettings } from "@/lib/cms-types";

interface SiteFooterProps {
  services: CmsService[];
  settings: WebsiteSettings;
  copyright?: string;
}

export default function SiteFooter({
  services,
  settings,
  copyright = "© 2026 FLUXIFYDEV. ALL RIGHTS RESERVED.",
}: SiteFooterProps) {
  const publishedServices = services
    .filter((s) => s.isPublished)
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  const cleanWa = settings.whatsapp.replace(/[^0-9]/g, "");
  const wordStart = settings.wordmark.slice(0, 7) || "FLUXIFY";
  const wordEnd = settings.wordmark.slice(7) || "DEV";

  return (
    <footer className="bg-surface text-on-surface pt-gutter-2xl overflow-hidden">
      <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-xl pb-gutter-2xl border-b border-border">
          <div>
            <div className="flex items-center gap-gutter-sm mb-gutter-md">
              <img
                src="/images/fluxifydev-logo.jpg"
                alt={`${settings.wordmark} mark`}
                className="w-7 h-7 rounded-md object-cover shrink-0"
              />
              <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                {settings.wordmark}
              </span>
            </div>
            <p className="font-body text-body-md text-on-surface-variant max-w-xs">
              Creative digital agency in {settings.address} crafting kinetic, high-converting websites for ambitious businesses.
            </p>
          </div>

          <div>
            <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest block mb-gutter-md">
              NAVIGATION
            </span>
            <ul className="flex flex-col gap-gutter-sm font-body text-body-md">
              <li>
                <Link href="/" className="text-on-surface hover:text-primary transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/services" className="text-on-surface hover:text-primary transition-colors">
                  Services
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-on-surface hover:text-primary transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-on-surface hover:text-primary transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/start-project" className="text-primary hover:underline transition-colors">
                  Start a Project
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest block mb-gutter-md">
              SERVICES
            </span>
            <ul className="flex flex-col gap-gutter-sm font-body text-body-md">
              {publishedServices.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/services/${encodeURIComponent(s.slug)}`}
                    className="text-on-surface-variant hover:text-primary transition-colors"
                  >
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest block mb-gutter-md">
              CONNECT
            </span>
            <ul className="flex flex-col gap-gutter-sm font-body text-body-md">
              <li>
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="text-on-surface hover:text-primary transition-colors break-all"
                >
                  {settings.contactEmail}
                </a>
              </li>
              <li>
                <a
                  href={`tel:${settings.phone.replace(/\s+/g, "")}`}
                  className="text-on-surface hover:text-primary transition-colors tabular-nums"
                >
                  {settings.phone}
                </a>
              </li>
              <li className="flex items-center gap-gutter-md pt-gutter-sm">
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
                  className="font-label text-label-sm text-on-surface-variant uppercase hover:text-primary"
                >
                  Instagram
                </a>
                <a
                  href={settings.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-label text-label-sm text-on-surface-variant uppercase hover:text-primary"
                >
                  LinkedIn
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="py-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-md text-on-surface-variant font-label text-label-sm uppercase tracking-wider">
          <span>{copyright}</span>
          <span>{settings.address.toUpperCase()}</span>
        </div>
      </div>

      <div className="w-full px-gutter-md md:px-page-margin pt-gutter-md pb-0 select-none overflow-hidden">
        <div className="flex items-center justify-center gap-gutter-sm md:gap-gutter-lg w-full opacity-95">
          <img
            src="/images/fluxifydev-logo.jpg"
            alt={`${settings.wordmark} logo`}
            className="w-8 h-8 sm:w-12 sm:h-12 md:w-20 md:h-20 rounded-lg sm:rounded-xl md:rounded-2xl object-cover shrink-0"
          />
          <div className="font-display text-display-xl-mobile md:text-display-xl text-on-surface uppercase tracking-tighter leading-none">
            {wordStart}
            <span className="text-primary">{wordEnd}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
