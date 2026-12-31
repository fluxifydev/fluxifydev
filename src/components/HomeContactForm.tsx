"use client";

import { useState } from "react";

export default function HomeContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !email.includes("@") || !message.trim()) {
      setStatus("error");
      return;
    }
    setSubmitting(true);
    setStatus("idle");
    try {
      const res = await fetch("/api/cms/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || "N/A",
          company: "Homepage Enquiry",
          body: message.trim(),
          source: "home",
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setStatus("success");
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
    } catch {
      setStatus("error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="lg:col-span-7 flex flex-col gap-gutter-xl" noValidate>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-xl">
        <label className="flex flex-col gap-gutter-xs w-full">
          <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
            Name
          </span>
          <input
            type="text"
            name="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full bg-surface-container-low text-on-surface placeholder-on-surface-variant border-0 border-b border-border px-0 py-gutter-md font-body text-body-lg focus:ring-0 focus:border-primary transition-colors duration-state-change"
          />
        </label>

        <label className="flex flex-col gap-gutter-xs w-full">
          <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
            Email
          </span>
          <input
            type="email"
            name="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            inputMode="email"
            className="w-full bg-surface-container-low text-on-surface placeholder-on-surface-variant border-0 border-b border-border px-0 py-gutter-md font-body text-body-lg focus:ring-0 focus:border-primary transition-colors duration-state-change"
          />
        </label>
      </div>

      <label className="flex flex-col gap-gutter-xs w-full">
        <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
          Phone
        </span>
        <input
          type="tel"
          name="phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+91 98765 43210"
          inputMode="tel"
          className="w-full bg-surface-container-low text-on-surface placeholder-on-surface-variant border-0 border-b border-border px-0 py-gutter-md font-body text-body-lg focus:ring-0 focus:border-primary transition-colors duration-state-change"
        />
      </label>

      <label className="flex flex-col gap-gutter-xs w-full">
        <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
          Message
        </span>
        <textarea
          name="message"
          rows={3}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about your business and goals..."
          className="w-full bg-surface-container-low text-on-surface placeholder-on-surface-variant border-0 border-b border-border px-0 py-gutter-md font-body text-body-lg focus:ring-0 focus:border-primary transition-colors duration-state-change resize-none"
        />
      </label>

      <div className="flex flex-wrap items-center gap-gutter-lg pt-gutter-sm">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-xl py-gutter-md rounded-none font-label text-label-lg uppercase tracking-wider transition-transform duration-state-change hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
        >
          <span>{submitting ? "Sending..." : "Send Message"}</span>
          <span className="material-symbols-outlined" aria-hidden="true">
            arrow_outward
          </span>
        </button>

        {status === "success" && (
          <span
            className="font-label text-label-sm text-primary uppercase tracking-widest"
            role="status"
          >
            Message received and synced with CMS — we&apos;ll reply shortly.
          </span>
        )}
        {status === "error" && (
          <span
            className="font-label text-label-sm text-error uppercase tracking-widest"
            role="alert"
          >
            Please enter your name, a valid email, and your message.
          </span>
        )}
      </div>
    </form>
  );
}
