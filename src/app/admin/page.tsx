import type { Metadata } from "next";
import AdminDashboardClient from "@/components/admin/AdminDashboardClient";
import { readCmsDb } from "@/lib/cms-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "FLUXIFYDEV — Admin CMS Dashboard",
  description:
    "Manage website content, dynamic services, portfolio projects, client inquiries, and studio settings.",
};

export default async function AdminPage() {
  const db = await readCmsDb();
  return <AdminDashboardClient initialDb={db} />;
}
