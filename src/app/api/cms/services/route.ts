import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  appendLog,
  formatShortDate,
  getRequestActorHeaders,
  resolveAdminActor,
  updateCmsDb,
} from "@/lib/cms-store";
import type { CmsService } from "@/lib/cms-types";

function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export async function POST(req: Request) {
  try {
    const actorHeaders = await getRequestActorHeaders();
    const body = (await req.json()) as Partial<CmsService> & { duplicateFromId?: string };

    const outcome = await updateCmsDb((db) => {
      const actor = resolveAdminActor(db, actorHeaders);
      if (body.duplicateFromId) {
        const src = db.services.find((s) => s.id === body.duplicateFromId);
        if (!src) return { error: "Source service not found", status: 404 as const };
        const copy: CmsService = {
          ...structuredClone(src),
          id: `svc-${Date.now()}`,
          serviceNumber: String(db.services.length + 1).padStart(2, "0"),
          name: `${src.name} (Copy)`,
          slug: `${src.slug}-copy-${String(Date.now()).slice(-4)}`,
          isPublished: false,
          status: "Draft",
          displayOrder: db.services.length + 1,
          updatedAt: formatShortDate(),
        };
        db.services.push(copy);
        appendLog(db, actor, "DUPLICATED", `Service: ${copy.name}`);
        return { service: copy, status: 201 as const };
      }

      const name = String(body.name || "").trim();
      const serviceNumber = String(body.serviceNumber || "").trim();
      const slug = slugify(String(body.slug || name));
      const shortDescription = String(body.shortDescription || "").trim();
      const heroHeadline = String(body.heroHeadline || "").trim();

      if (!name || !serviceNumber || !slug || !shortDescription || !heroHeadline) {
        return {
          error:
            "Service Number, Name, Unique Slug, Short Description, and Hero Headline are required.",
          status: 400 as const,
        };
      }

      const duplicate = db.services.some((s) => s.slug === slug && s.id !== body.id);
      if (duplicate) {
        return {
          error: "That URL slug is already in use by another service.",
          status: 409 as const,
        };
      }

      const statusMode = body.status || (body.isPublished ? "Published" : "Draft");
      const nextService: CmsService = {
        id: body.id || `svc-${Date.now()}`,
        serviceNumber,
        name,
        slug,
        category: String(body.category || "Digital Service").trim(),
        icon: String(body.icon || "layers").trim(),
        shortDescription,
        heroHeadline,
        heroDescription: String(body.heroDescription || shortDescription).trim(),
        heroImage: body.heroImage || "/images/project_marketplace_choice.png",
        heroCtaText: String(body.heroCtaText || "START A PROJECT").trim(),
        heroCtaDestination: String(body.heroCtaDestination || "/start-project").trim(),
        introductionHeading: String(body.introductionHeading || name.toUpperCase()).trim(),
        introductionDescription: String(
          body.introductionDescription || shortDescription
        ).trim(),
        introductionImage: body.introductionImage || "/images/project_coffee_house.png",
        features: Array.isArray(body.features) ? body.features : [],
        contentSections: Array.isArray(body.contentSections) ? body.contentSections : [],
        relatedServices: Array.isArray(body.relatedServices) ? body.relatedServices : [],
        seoTitle: String(body.seoTitle || `${name} | FLUXIFYDEV`).trim(),
        metaDescription: String(body.metaDescription || shortDescription).trim(),
        isFeatured: Boolean(body.isFeatured ?? true),
        isPublished: statusMode === "Published",
        status: statusMode,
        displayOrder: Number(body.displayOrder) || db.services.length + 1,
        updatedAt: formatShortDate(),
      };

      const existingIdx = db.services.findIndex((s) => s.id === nextService.id);
      if (existingIdx !== -1) {
        db.services[existingIdx] = nextService;
        appendLog(db, actor, "UPDATED", `Service: ${nextService.name}`);
      } else {
        db.services.push(nextService);
        appendLog(db, actor, "CREATED", `Service: ${nextService.name}`);
      }

      return { service: nextService, status: 200 as const };
    });

    if ("error" in outcome.result) {
      return NextResponse.json(
        { error: outcome.result.error },
        { status: outcome.result.status }
      );
    }

    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath(`/services/${outcome.result.service.slug}`);
    revalidatePath("/about");
    revalidatePath("/contact");
    revalidatePath("/start-project");

    return NextResponse.json(outcome.result.service, { status: outcome.result.status });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
