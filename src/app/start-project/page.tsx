import type { Metadata } from "next";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import StartProjectWizard from "@/components/StartProjectWizard";
import { readCmsDb } from "@/lib/cms-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Start a Project — FLUXIFYDEV Kinetic Typography Digital Agency",
  description:
    "Tell us about your website or web application goals using our 5-step project planner.",
};

export default async function StartProjectPage() {
  const db = await readCmsDb();

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <SiteHeader services={db.services} wordmark={db.settings.wordmark} />
      <main className="flex-1">
        <StartProjectWizard />
      </main>
      <SiteFooter
        services={db.services}
        settings={db.settings}
        copyright={db.content.footerCopyright}
      />
    </div>
  );
}
