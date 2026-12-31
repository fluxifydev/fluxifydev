"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { CmsService } from "@/lib/cms-types";
import VisitorTracker from "./VisitorTracker";

interface SiteHeaderProps {
  services: CmsService[];
  wordmark?: string;
}

export default function SiteHeader({
  services,
  wordmark = "FLUXIFYDEV",
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const publishedServices = services
    .filter((s) => s.isPublished)
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDropdownOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    setMobileOpen(false);
    setDropdownOpen(false);
  }, [pathname]);

  const isHome = pathname === "/";
  const isServices = pathname.startsWith("/services");
  const isAbout = pathname === "/about";
  const isContact = pathname === "/contact";

  const wordStart = wordmark.slice(0, 7) || "FLUXIFY";
  const wordEnd = wordmark.slice(7) || "DEV";

  return (
    <>
      <VisitorTracker />
      <header className="sticky top-0 z-50 bg-surface border-b border-border">
        <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin h-20 flex items-center justify-between gap-gutter-lg">
          <Link
            href="/"
            className="inline-flex items-center gap-gutter-sm font-display text-subhead-lg text-on-surface tracking-tight uppercase hover:text-primary transition-colors duration-state-change"
          >
            <img
              src="/images/fluxifydev-logo.jpg"
              alt={`${wordmark} logo`}
              className="w-8 h-8 rounded-lg object-cover shrink-0"
            />
            <span>
              {wordStart}
              <span className="text-primary">{wordEnd}</span>
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-gutter-xl">
            <Link
              href="/"
              className={`nav-link-line font-label text-label-sm uppercase transition-colors duration-state-change ${
                isHome ? "text-primary" : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              Home
            </Link>

            <div
              ref={dropdownRef}
              className="relative group"
              onMouseEnter={() => setDropdownOpen(true)}
              onMouseLeave={() => setDropdownOpen(false)}
            >
              <button
                type="button"
                aria-expanded={dropdownOpen}
                aria-haspopup="true"
                onClick={(e) => {
                  e.stopPropagation();
                  setDropdownOpen((prev) => !prev);
                }}
                className={`nav-link-line inline-flex items-center gap-gutter-xs font-label text-label-sm uppercase transition-colors duration-state-change py-gutter-sm ${
                  isServices ? "text-primary" : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span>Services</span>
                <span
                  className={`material-symbols-outlined text-body-md transition-transform duration-state-change ${
                    dropdownOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </button>

              {dropdownOpen && (
                <div className="absolute left-0 top-full pt-gutter-xs w-72 z-50">
                  <div className="bg-surface-container-low border border-border divide-y divide-border">
                    <Link
                      href="/services"
                      className="flex items-center justify-between px-gutter-md py-gutter-md font-label text-label-sm uppercase text-primary hover:bg-surface-container transition-colors"
                    >
                      <span>Services Overview</span>
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        arrow_outward
                      </span>
                    </Link>
                    <div className="divide-y divide-border">
                      {publishedServices.map((s, idx) => (
                        <Link
                          key={s.id}
                          href={`/services/${encodeURIComponent(s.slug)}`}
                          className="flex items-center justify-between px-gutter-md py-gutter-sm font-body text-body-md text-on-surface hover:bg-surface-container hover:text-primary transition-colors"
                        >
                          <span>{s.name}</span>
                          <span className="font-numeral text-label-lg text-secondary-typography">
                            {s.serviceNumber || String(idx + 1).padStart(2, "0")}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/about"
              className={`nav-link-line font-label text-label-sm uppercase transition-colors duration-state-change ${
                isAbout ? "text-primary" : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              About Us
            </Link>

            <Link
              href="/contact"
              className={`nav-link-line font-label text-label-sm uppercase transition-colors duration-state-change ${
                isContact ? "text-primary" : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              Contact
            </Link>
          </nav>

          <div className="flex items-center gap-gutter-md">
            <Link
              href="/start-project"
              className="hidden sm:inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-none font-label text-label-lg uppercase tracking-wider transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
            >
              <span>Start a Project</span>
            </Link>

            <button
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-12 h-12 bg-surface text-on-surface border border-border rounded-none transition-colors duration-state-change hover:border-primary hover:text-primary"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-surface text-on-surface flex flex-col justify-between p-gutter-lg overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <div className="flex items-center justify-between border-b border-border pb-gutter-md">
            <span className="inline-flex items-center gap-gutter-sm font-display text-subhead-lg uppercase">
              <img
                src="/images/fluxifydev-logo.jpg"
                alt={`${wordmark} logo`}
                className="w-8 h-8 rounded-lg object-cover shrink-0"
              />
              <span>
                {wordStart}
                <span className="text-primary">{wordEnd}</span>
              </span>
            </span>
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center w-12 h-12 bg-surface text-on-surface border border-border rounded-none hover:border-primary hover:text-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <nav className="flex flex-col gap-gutter-md py-gutter-xl">
            <Link
              href="/"
              className={`font-display text-display-lg-mobile uppercase transition-colors ${
                isHome ? "text-primary" : "text-on-surface hover:text-primary"
              }`}
            >
              01 / Home
            </Link>
            <div className="flex flex-col gap-gutter-sm">
              <Link
                href="/services"
                className={`font-display text-display-lg-mobile uppercase transition-colors ${
                  isServices ? "text-primary" : "text-on-surface hover:text-primary"
                }`}
              >
                02 / Services
              </Link>
              <div className="flex flex-col gap-gutter-xs pl-gutter-lg border-l border-border">
                <Link
                  href="/services"
                  className="font-label text-label-sm uppercase text-primary py-gutter-xs"
                >
                  Services Overview
                </Link>
                {publishedServices.map((s) => (
                  <Link
                    key={s.id}
                    href={`/services/${encodeURIComponent(s.slug)}`}
                    className="font-label text-label-sm uppercase text-on-surface-variant hover:text-primary py-gutter-xs"
                  >
                    {s.name}
                  </Link>
                ))}
              </div>
            </div>
            <Link
              href="/about"
              className={`font-display text-display-lg-mobile uppercase transition-colors ${
                isAbout ? "text-primary" : "text-on-surface hover:text-primary"
              }`}
            >
              03 / About Us
            </Link>
            <Link
              href="/contact"
              className={`font-display text-display-lg-mobile uppercase transition-colors ${
                isContact ? "text-primary" : "text-on-surface hover:text-primary"
              }`}
            >
              04 / Contact
            </Link>
          </nav>

          <div className="border-t border-border pt-gutter-lg flex flex-col gap-gutter-md">
            <Link
              href="/start-project"
              className="w-full inline-flex items-center justify-center bg-primary text-on-primary py-gutter-md font-label text-label-lg uppercase tracking-wider"
            >
              START A PROJECT
            </Link>
            <p className="font-label text-label-sm text-on-surface-variant uppercase">
              CREATIVE DIGITAL AGENCY — KERALA, INDIA.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
