import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  appendLog,
  getRequestActorHeaders,
  resolveAdminActor,
  updateCmsDb,
} from "@/lib/cms-store";

type CollectionName =
  | "technologies"
  | "team"
  | "faqs"
  | "testimonials"
  | "media";

function parseTeamLinks(raw: unknown): { label: string; href: string }[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((lnk) => ({
      label: String((lnk as { label?: unknown })?.label || "").trim(),
      href: String((lnk as { href?: unknown })?.href || "").trim(),
    }))
    .filter((lnk) => lnk.label.length > 0 && lnk.href.length > 0);
}

export async function POST(req: Request) {
  try {
    const actorHeaders = await getRequestActorHeaders();
    const { collection, item } = (await req.json()) as {
      collection: CollectionName;
      item: Record<string, unknown>;
    };

    const { result } = await updateCmsDb((db) => {
      const actor = resolveAdminActor(db, actorHeaders);
      const id = item.id ?? Date.now();
      if (collection === "technologies") {
        const fontType = item.fontType === "headline" ? "headline" : "display";
        const entry = {
          id: Number(id),
          order: db.technologies.length + 1,
          name: String(item.name || "NEW TECH").toUpperCase(),
          category: String(item.category || "Tooling"),
          icon: String(item.icon || "code"),
          fontType: fontType as "display" | "headline",
          row: (Number(item.row) === 2 ? 2 : 1) as 1 | 2,
          accent: Boolean(item.accent),
        };
        db.technologies.push(entry);
        appendLog(db, actor, "ADDED", `Tech: ${entry.name}`);
        return entry;
      }
      if (collection === "team") {
        const links = parseTeamLinks(item.links);
        const entry = {
          id: Number(id),
          name: String(item.name || "New Member"),
          role: String(item.role || "Specialist"),
          bio: String(item.bio || "Digital studio contributor."),
          photo: String(item.photo || "/images/team_nazal_rahman.png"),
          links,
        };
        db.team.push(entry);
        appendLog(db, actor, "ADDED", `Team: ${entry.name}`);
        return entry;
      }
      if (collection === "faqs") {
        const entry = {
          id: Number(id),
          q: String(item.q || "New Question?"),
          a: String(item.a || "Answer pending."),
        };
        db.faqs.push(entry);
        appendLog(db, actor, "ADDED", `FAQ: ${entry.q.slice(0, 32)}`);
        return entry;
      }
      if (collection === "testimonials") {
        const entry = {
          id: Number(id),
          client: String(item.client || "Client Name"),
          company: String(item.company || "Partner Co."),
          quote: String(item.quote || "Great experience working with Fluxifydev."),
          published: item.published !== false,
        };
        db.testimonials.push(entry);
        appendLog(db, actor, "ADDED", `Testimonial: ${entry.client}`);
        return entry;
      }
      if (collection === "media") {
        const entry = {
          id: `m-${Date.now()}`,
          name: String(item.name || "uploaded_asset.png"),
          type: (item.type === "team" ? "team" : "project") as "project" | "team",
          path: String(item.path || "/images/project_core_comet.png"),
          size: String(item.size || "420 KB"),
        };
        db.media.unshift(entry);
        appendLog(db, actor, "UPLOADED", entry.name);
        return entry;
      }
      return null;
    });

    if (!result) {
      return NextResponse.json({ error: "Unknown collection" }, { status: 400 });
    }

    revalidatePath("/");
    revalidatePath("/about");
    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid collection payload" }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  try {
    const actorHeaders = await getRequestActorHeaders();
    const { collection, id, item } = (await req.json()) as {
      collection: CollectionName;
      id: string | number;
      item: Record<string, unknown>;
    };

    if (!collection || id === undefined || id === null) {
      return NextResponse.json({ error: "Missing collection or id" }, { status: 400 });
    }

    const { result } = await updateCmsDb((db) => {
      const actor = resolveAdminActor(db, actorHeaders);
      if (collection === "technologies") {
        const idx = db.technologies.findIndex((t) => String(t.id) === String(id));
        if (idx === -1) return null;
        const curr = db.technologies[idx];
        const nextFontType =
          item.fontType !== undefined
            ? item.fontType === "headline"
              ? "headline"
              : "display"
            : curr.fontType || (curr.accent ? "display" : "headline");
        db.technologies[idx] = {
          ...curr,
          name: String(item.name ?? curr.name).toUpperCase(),
          category: String(item.category ?? curr.category),
          fontType: nextFontType,
          row: (item.row !== undefined ? (Number(item.row) === 2 ? 2 : 1) : curr.row) as
            | 1
            | 2,
          accent: item.accent !== undefined ? Boolean(item.accent) : curr.accent,
        };
        appendLog(db, actor, "UPDATED", `Tech: ${db.technologies[idx].name}`);
        return db.technologies[idx];
      }
      if (collection === "team") {
        const idx = db.team.findIndex((m) => String(m.id) === String(id));
        if (idx === -1) return null;
        const curr = db.team[idx];
        const nextLinks =
          item.links !== undefined ? parseTeamLinks(item.links) : curr.links || [];
        db.team[idx] = {
          ...curr,
          name: String(item.name ?? curr.name),
          role: String(item.role ?? curr.role),
          bio: String(item.bio ?? curr.bio),
          photo: String(item.photo ?? curr.photo),
          links: nextLinks,
        };
        delete db.team[idx].social;
        appendLog(db, actor, "UPDATED", `Team: ${db.team[idx].name}`);
        return db.team[idx];
      }
      if (collection === "faqs") {
        const idx = db.faqs.findIndex((f) => String(f.id) === String(id));
        if (idx === -1) return null;
        const curr = db.faqs[idx];
        db.faqs[idx] = {
          ...curr,
          q: String(item.q ?? curr.q),
          a: String(item.a ?? curr.a),
        };
        appendLog(db, actor, "UPDATED", `FAQ: ${db.faqs[idx].q.slice(0, 32)}`);
        return db.faqs[idx];
      }
      if (collection === "testimonials") {
        const idx = db.testimonials.findIndex((t) => String(t.id) === String(id));
        if (idx === -1) return null;
        const curr = db.testimonials[idx];
        db.testimonials[idx] = {
          ...curr,
          client: String(item.client ?? curr.client),
          company: String(item.company ?? curr.company),
          quote: String(item.quote ?? curr.quote),
          published: item.published !== undefined ? Boolean(item.published) : curr.published,
        };
        appendLog(db, actor, "UPDATED", `Testimonial: ${db.testimonials[idx].client}`);
        return db.testimonials[idx];
      }
      return null;
    });

    if (!result) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    revalidatePath("/");
    revalidatePath("/about");
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Invalid collection update payload" }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const collection = searchParams.get("collection") as CollectionName | null;
  const id = searchParams.get("id");

  if (!collection || !id) {
    return NextResponse.json({ error: "Missing collection or id" }, { status: 400 });
  }

  const actorHeaders = await getRequestActorHeaders();
  await updateCmsDb((db) => {
    const actor = resolveAdminActor(db, actorHeaders);
    if (collection === "technologies") {
      db.technologies = db.technologies.filter((t) => String(t.id) !== id);
    } else if (collection === "team") {
      db.team = db.team.filter((m) => String(m.id) !== id);
    } else if (collection === "faqs") {
      db.faqs = db.faqs.filter((f) => String(f.id) !== id);
    } else if (collection === "testimonials") {
      db.testimonials = db.testimonials.filter((t) => String(t.id) !== id);
    } else if (collection === "media") {
      db.media = db.media.filter((m) => String(m.id) !== id);
    }
    appendLog(db, actor, "DELETED", `${collection} #${id}`);
  });

  revalidatePath("/");
  revalidatePath("/about");
  return NextResponse.json({ ok: true });
}
