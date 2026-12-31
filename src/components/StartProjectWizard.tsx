"use client";

import Link from "next/link";
import { useState } from "react";

const PROJECT_TYPES = [
  "Business Website",
  "E-commerce Website",
  "Portfolio Website",
  "Landing Page",
  "Web Application",
  "Other",
];

const STEPS = [
  { num: 1, label: "01. You" },
  { num: 2, label: "02. Type" },
  { num: 3, label: "03. Scope" },
  { num: 4, label: "04. Details" },
  { num: 5, label: "05. Review" },
];

export default function StartProjectWizard() {
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [business, setBusiness] = useState("");
  const [projectType, setProjectType] = useState("Business Website");
  const [description, setDescription] = useState("");
  const [features, setFeatures] = useState("");
  const [domain, setDomain] = useState("No, need help registering");
  const [branding, setBranding] = useState("Yes, logo & brand colors ready");
  const [budget, setBudget] = useState("Not specified");
  const [targetDate, setTargetDate] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function validateStep(s: number): boolean {
    if (s === 1) {
      return Boolean(name.trim() && email.trim() && email.includes("@") && phone.trim());
    }
    if (s === 3) {
      return Boolean(description.trim());
    }
    return true;
  }

  function handleNext() {
    if (!validateStep(step)) {
      setError(true);
      return;
    }
    setError(false);
    if (step < 5) setStep(step + 1);
  }

  function handleBack() {
    setError(false);
    if (step > 1) setStep(step - 1);
  }

  function handleJump(target: number) {
    if (target < step || validateStep(step)) {
      setError(false);
      setStep(target);
    } else {
      setError(true);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateStep(1) || !validateStep(3)) {
      setError(true);
      return;
    }
    setSubmitting(true);
    setError(false);

    const summaryParts = [
      `[PROJECT ENQUIRY: ${projectType}] ${description.trim()}`,
      features.trim() ? `Features: ${features.trim()}` : null,
      `Domain: ${domain}`,
      `Branding: ${branding}`,
      `Budget: ${budget}`,
      targetDate ? `Target Date: ${targetDate}` : null,
      notes.trim() ? `Notes: ${notes.trim()}` : null,
    ].filter(Boolean);

    try {
      const res = await fetch("/api/cms/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          company: business.trim() || projectType,
          body: summaryParts.join(" | "),
          source: "start-project",
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setSubmitted(true);
    } catch {
      setError(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <section className="border-b border-border pt-gutter-xl md:pt-gutter-2xl pb-gutter-2xl">
        <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-xl border-b border-border">
            <span className="font-label text-label-sm text-primary uppercase tracking-widest">
              PROJECT ENQUIRY
            </span>
            <span className="font-numeral text-headline-md text-on-surface tabular-nums">
              STEP 0{step} / 05
            </span>
          </div>
          <div className="pt-gutter-2xl">
            <h1 className="font-display text-display-xl-mobile md:text-display-xl text-on-surface uppercase leading-none text-balance">
              LET&apos;S BUILD YOUR <span className="text-primary">NEXT BIG THING.</span>
            </h1>
          </div>
        </div>
      </section>

      <section className="border-b border-border py-gutter-2xl md:py-section bg-surface-container-low">
        <div className="max-w-4xl mx-auto px-gutter-md md:px-page-margin">
          <div className="grid grid-cols-5 border border-border bg-surface mb-gutter-2xl">
            {STEPS.map((s) => {
              const cls =
                s.num === step
                  ? "bg-primary text-on-primary"
                  : s.num < step
                  ? "bg-surface-container text-primary"
                  : "bg-surface text-on-surface-variant";
              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => handleJump(s.num)}
                  className={`p-gutter-md text-left font-label text-label-sm uppercase ${
                    s.num < 5 ? "border-r border-border" : ""
                  } ${cls}`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleSubmit}
            className="bg-surface border border-border p-gutter-xl md:p-gutter-2xl flex flex-col gap-gutter-xl"
            noValidate
          >
            {!submitted && step === 1 && (
              <div className="flex flex-col gap-gutter-lg">
                <div className="border-b border-border pb-gutter-md">
                  <span className="font-label text-label-sm text-primary uppercase">
                    STEP 01 — ABOUT YOU
                  </span>
                  <h2 className="font-headline text-headline-md text-on-surface uppercase mt-gutter-xs">
                    YOUR CONTACT DETAILS
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Full Name *
                    </span>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full bg-surface-container-low text-on-surface border border-border px-gutter-md py-gutter-md font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Email *
                    </span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full bg-surface-container-low text-on-surface border border-border px-gutter-md py-gutter-md font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Phone Number *
                    </span>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full bg-surface-container-low text-on-surface border border-border px-gutter-md py-gutter-md font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Business Name
                    </span>
                    <input
                      type="text"
                      value={business}
                      onChange={(e) => setBusiness(e.target.value)}
                      placeholder="Your company or brand"
                      className="w-full bg-surface-container-low text-on-surface border border-border px-gutter-md py-gutter-md font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    />
                  </label>
                </div>
              </div>
            )}

            {!submitted && step === 2 && (
              <div className="flex flex-col gap-gutter-lg">
                <div className="border-b border-border pb-gutter-md">
                  <span className="font-label text-label-sm text-primary uppercase">
                    STEP 02 — PROJECT TYPE
                  </span>
                  <h2 className="font-headline text-headline-md text-on-surface uppercase mt-gutter-xs">
                    WHAT ARE WE BUILDING?
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  {PROJECT_TYPES.map((type) => (
                    <label
                      key={type}
                      className={`flex items-center gap-gutter-md p-gutter-lg border cursor-pointer hover:border-primary ${
                        projectType === type
                          ? "border-primary bg-surface-container"
                          : "border-border bg-surface-container-low"
                      }`}
                    >
                      <input
                        type="radio"
                        name="projectType"
                        value={type}
                        checked={projectType === type}
                        onChange={() => setProjectType(type)}
                        className="text-primary bg-surface border-border focus:ring-0"
                      />
                      <span className="font-headline text-subhead-md text-on-surface uppercase">
                        {type}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {!submitted && step === 3 && (
              <div className="flex flex-col gap-gutter-lg">
                <div className="border-b border-border pb-gutter-md">
                  <span className="font-label text-label-sm text-primary uppercase">
                    STEP 03 — REQUIREMENTS
                  </span>
                  <h2 className="font-headline text-headline-md text-on-surface uppercase mt-gutter-xs">
                    PROJECT SCOPE &amp; ASSETS
                  </h2>
                </div>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Project Description *
                  </span>
                  <textarea
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe your business, goals, and what the website should achieve..."
                    className="w-full bg-surface-container-low text-on-surface border border-border px-gutter-md py-gutter-md font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Required Features
                  </span>
                  <input
                    type="text"
                    value={features}
                    onChange={(e) => setFeatures(e.target.value)}
                    placeholder="e.g. Booking form, WhatsApp integration, Admin CMS, SEO"
                    className="w-full bg-surface-container-low text-on-surface border border-border px-gutter-md py-gutter-md font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                  />
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Existing Domain?
                    </span>
                    <select
                      value={domain}
                      onChange={(e) => setDomain(e.target.value)}
                      className="w-full bg-surface-container-low text-on-surface border border-border px-gutter-md py-gutter-md font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    >
                      <option value="No, need help registering">No, need help registering</option>
                      <option value="Yes, I already have a domain">
                        Yes, I already have a domain
                      </option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Existing Logo or Branding?
                    </span>
                    <select
                      value={branding}
                      onChange={(e) => setBranding(e.target.value)}
                      className="w-full bg-surface-container-low text-on-surface border border-border px-gutter-md py-gutter-md font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    >
                      <option value="Yes, logo & brand colors ready">
                        Yes, logo &amp; brand colors ready
                      </option>
                      <option value="No, need branding assistance">
                        No, need branding assistance
                      </option>
                    </select>
                  </label>
                </div>
              </div>
            )}

            {!submitted && step === 4 && (
              <div className="flex flex-col gap-gutter-lg">
                <div className="border-b border-border pb-gutter-md">
                  <span className="font-label text-label-sm text-primary uppercase">
                    STEP 04 — PROJECT DETAILS
                  </span>
                  <h2 className="font-headline text-headline-md text-on-surface uppercase mt-gutter-xs">
                    TIMELINE &amp; BUDGET
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Budget Range (Optional)
                    </span>
                    <select
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="w-full bg-surface-container-low text-on-surface border border-border px-gutter-md py-gutter-md font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    >
                      <option value="Not specified">Prefer to discuss</option>
                      <option value="₹15,000 – ₹30,000">₹15,000 – ₹30,000</option>
                      <option value="₹30,000 – ₹75,000">₹30,000 – ₹75,000</option>
                      <option value="₹75,000+">₹75,000+</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Expected Completion Date (Optional)
                    </span>
                    <input
                      type="date"
                      value={targetDate}
                      onChange={(e) => setTargetDate(e.target.value)}
                      className="w-full bg-surface-container-low text-on-surface border border-border px-gutter-md py-gutter-md font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    />
                  </label>
                </div>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Additional Information
                  </span>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Any reference links, inspirations, or specific questions..."
                    className="w-full bg-surface-container-low text-on-surface border border-border px-gutter-md py-gutter-md font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                  />
                </label>
              </div>
            )}

            {!submitted && step === 5 && (
              <div className="flex flex-col gap-gutter-lg">
                <div className="border-b border-border pb-gutter-md">
                  <span className="font-label text-label-sm text-primary uppercase">
                    STEP 05 — REVIEW &amp; SUBMIT
                  </span>
                  <h2 className="font-headline text-headline-md text-on-surface uppercase mt-gutter-xs">
                    CONFIRM YOUR ENQUIRY
                  </h2>
                </div>
                <div className="bg-surface-container-low border border-border p-gutter-lg grid grid-cols-1 md:grid-cols-2 gap-gutter-md font-body text-body-md">
                  <div>
                    <span className="font-label text-label-sm text-primary uppercase block">
                      Full Name
                    </span>
                    <span className="text-on-surface">{name}</span>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-primary uppercase block">
                      Email
                    </span>
                    <span className="text-on-surface">{email}</span>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-primary uppercase block">
                      Phone
                    </span>
                    <span className="text-on-surface">{phone}</span>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-primary uppercase block">
                      Business
                    </span>
                    <span className="text-on-surface">{business || "Not specified"}</span>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-primary uppercase block">
                      Project Type
                    </span>
                    <span className="text-on-surface">{projectType}</span>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-primary uppercase block">
                      Budget
                    </span>
                    <span className="text-on-surface">{budget}</span>
                  </div>
                  <div className="md:col-span-2">
                    <span className="font-label text-label-sm text-primary uppercase block">
                      Description
                    </span>
                    <span className="text-on-surface-variant">{description}</span>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="p-gutter-md bg-surface-container border border-error text-error font-label text-label-sm uppercase">
                Please complete all required fields in this step before continuing.
              </div>
            )}

            {submitted && (
              <div className="p-gutter-xl bg-surface-container border border-primary flex flex-col gap-gutter-md">
                <span className="font-label text-label-sm text-primary uppercase">
                  ENQUIRY SUBMITTED
                </span>
                <h3 className="font-display text-headline-lg text-on-surface uppercase">
                  THANK YOU. WE&apos;VE RECEIVED YOUR PROJECT BRIEF.
                </h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Our team has logged your project details in the Fluxifydev CMS and will reach out
                  within 24 hours.
                </p>
                <div className="flex flex-wrap gap-gutter-md">
                  <Link
                    href="/"
                    className="inline-flex items-center gap-gutter-sm bg-primary text-on-primary px-gutter-lg py-gutter-sm font-label text-label-sm uppercase"
                  >
                    BACK TO HOME
                  </Link>
                </div>
              </div>
            )}

            {!submitted && (
              <div className="flex items-center justify-between border-t border-border pt-gutter-lg">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex items-center gap-gutter-xs bg-surface-container text-on-surface border border-border px-gutter-lg py-gutter-sm font-label text-label-lg uppercase hover:border-primary"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      arrow_back
                    </span>
                    <span>Back</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="ml-auto flex items-center gap-gutter-md">
                  {step < 5 ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-xl py-gutter-md font-label text-label-lg uppercase hover:-translate-y-0.5 transition-transform"
                    >
                      <span>Continue</span>
                      <span className="material-symbols-outlined" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-xl py-gutter-md font-label text-label-lg uppercase hover:-translate-y-0.5 transition-transform disabled:opacity-60"
                    >
                      <span>
                        {submitting ? "Submitting..." : "Submit Project Enquiry"}
                      </span>
                      <span className="material-symbols-outlined" aria-hidden="true">
                        check
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </form>
        </div>
      </section>
    </>
  );
}
