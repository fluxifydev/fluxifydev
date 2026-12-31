"use client";

import Link from "next/link";
import { useState } from "react";

export default function ContactPageForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [business, setBusiness] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (
      !name.trim() ||
      !email.trim() ||
      !email.includes("@") ||
      !subject.trim() ||
      !message.trim()
    ) {
      setError(true);
      setSuccess(false);
      return;
    }

    setError(false);
    setSubmitting(true);
    try {
      const res = await fetch("/api/cms/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || "N/A",
          company: business.trim() || subject.trim(),
          body: `[${subject.trim()}] ${message.trim()}`,
          source: "contact",
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setSuccess(true);
      setName("");
      setEmail("");
      setPhone("");
      setBusiness("");
      setSubject("");
      setMessage("");
    } catch {
      setError(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="lg:col-span-7 flex flex-col gap-gutter-xl" noValidate>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-xl">
        <label className="flex flex-col gap-gutter-xs w-full">
          <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
            Full Name *
          </span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full bg-surface text-on-surface placeholder-on-surface-variant border-0 border-b border-border px-gutter-sm py-gutter-md font-body text-body-lg focus:ring-0 focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-gutter-xs w-full">
          <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
            Email Address *
          </span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full bg-surface text-on-surface placeholder-on-surface-variant border-0 border-b border-border px-gutter-sm py-gutter-md font-body text-body-lg focus:ring-0 focus:border-primary"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-xl">
        <label className="flex flex-col gap-gutter-xs w-full">
          <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
            Phone Number
          </span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="w-full bg-surface text-on-surface placeholder-on-surface-variant border-0 border-b border-border px-gutter-sm py-gutter-md font-body text-body-lg focus:ring-0 focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-gutter-xs w-full">
          <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
            Business Name
          </span>
          <input
            type="text"
            value={business}
            onChange={(e) => setBusiness(e.target.value)}
            placeholder="Your company or brand"
            className="w-full bg-surface text-on-surface placeholder-on-surface-variant border-0 border-b border-border px-gutter-sm py-gutter-md font-body text-body-lg focus:ring-0 focus:border-primary"
          />
        </label>
      </div>

      <label className="flex flex-col gap-gutter-xs w-full">
        <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
          Subject *
        </span>
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Website redesign, new business site, SEO..."
          className="w-full bg-surface text-on-surface placeholder-on-surface-variant border-0 border-b border-border px-gutter-sm py-gutter-md font-body text-body-lg focus:ring-0 focus:border-primary"
        />
      </label>

      <label className="flex flex-col gap-gutter-xs w-full">
        <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
          Message *
        </span>
        <textarea
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about your project, goals, and timeline..."
          className="w-full bg-surface text-on-surface placeholder-on-surface-variant border-0 border-b border-border px-gutter-sm py-gutter-md font-body text-body-lg focus:ring-0 focus:border-primary resize-none"
        />
      </label>

      {error && (
        <div className="p-gutter-md bg-surface border border-error text-error font-label text-label-sm uppercase">
          Please fill in all required fields (Full Name, valid Email, Subject, and Message).
        </div>
      )}

      {success && (
        <div className="p-gutter-md bg-surface border border-primary text-primary font-label text-label-sm uppercase">
          Message received and synced with Fluxifydev CMS — we&apos;ll reply shortly.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-gutter-md">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-2xl py-gutter-md rounded-none font-label text-label-lg uppercase tracking-wider hover:-translate-y-0.5 transition-transform disabled:opacity-60"
        >
          <span>{submitting ? "SENDING..." : "SEND MESSAGE"}</span>
          <span className="material-symbols-outlined" aria-hidden="true">
            arrow_outward
          </span>
        </button>
        <Link
          href="/start-project"
          className="font-label text-label-sm text-on-surface-variant hover:text-primary uppercase underline"
        >
          Or use the 5-step Project Planner
        </Link>
      </div>
    </form>
  );
}
