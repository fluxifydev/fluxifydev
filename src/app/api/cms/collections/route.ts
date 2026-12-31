import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { appendLog, updateCmsDb } from "@/lib/cms-store";

type CollectionName =
  | "technologies"
  | "team"
  | "faqs"
  | "testimonials"
  | "media"
  | "admins";

export async function POST(req: Request) {
  try {
    const { collection, item } = (await req.json()) as {
      collection: CollectionName;
      item: Record<string, unknown>;
    };

    const { result } = await updateCmsDb((db) => {
      const id = item.id ?? Date.now();
      if (collection === "technologies") {
        const entry = {
          id: Number(id),
          order: db.technologies.length + 1,
          name: String(item.name || "NEW TECH").toUpperCase(),
          category: String(item.category || "Tooling"),
          icon: String(item.icon || "bolt"),
          row: (Number(item.row) === 2 ? 2 : 1) as 1 | 2,
          accent: Boolean(item.accent),
        };
        db.technologies.push(entry);
        appendLog(db, "Abdul Latheef", "ADDED", `Tech: ${entry.name}`);
        return entry;
      }
      if (collection === "team") {
        const entry = {
          id: Number(id),
          name: String(item.name || "New Member"),
          role: String(item.role || "Specialist"),
          bio: String(item.bio || "Digital studio contributor."),
          photo: String(item.photo || "/images/team_nazal_rahman.png"),
          social: String(item.social || "@fluxifydev"),
          links: [{ label: "LinkedIn", href: "https://linkedin.com" }],
        };
        db.team.push(entry);
        appendLog(db, "Abdul Latheef", "ADDED", `Team: ${entry.name}`);
        return entry;
      }
      if (collection === "faqs") {
        const entry = {
          id: Number(id),
          q: String(item.q || "New Question?"),
          a: String(item.a || "Answer pending."),
        };
        db.faqs.push(entry);
        appendLog(db, "Abdul Manaf", "ADDED", `FAQ: ${entry.q.slice(0, 32)}`);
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
        appendLog(db, "Abdul Manaf", "ADDED", `Testimonial: ${entry.client}`);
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
        appendLog(db, "Aslah Jinan", "UPLOADED", entry.name);
        return entry;
      }
      if (collection === "admins") {
        const entry = {
          id: Number(id),
          name: String(item.name || "New Admin"),
          email: String(item.email || "admin@fluxifydev.com"),
          role: String(item.role || "CONTENT EDITOR"),
          permissions: String(item.permissions || "Projects, Content, Media"),
          twoFactor: true,
          lastActive: "Invited",
        };
        db.admins.push(entry);
        appendLog(db, "Abdul Latheef", "INVITED", `Admin: ${entry.email}`);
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
    const { collection, id, item } = (await req.json()) as {
      collection: CollectionName;
      id: string | number;
      item: Record<string, unknown>;
    };

    if (!collection || id === undefined || id === null) {
      return NextResponse.json({ error: "Missing collection or id" }, { status: 400 });
    }

    const { result } = await updateCmsDb((db) => {
      if (collection === "technologies") {
        const idx = db.technologies.findIndex((t) => String(t.id) === String(id));
        if (idx === -1) return null;
        const curr = db.technologies[idx];
        db.technologies[idx] = {
          ...curr,
          name: String(item.name ?? curr.name).toUpperCase(),
          category: String(item.category ?? curr.category),
          icon: String(item.icon ?? curr.icon),
          row: (item.row !== undefined ? (Number(item.row) === 2 ? 2 : 1) : curr.row) as
            | 1
            | 2,
          accent: item.accent !== undefined ? Boolean(item.accent) : curr.accent,
        };
        appendLog(db, "Abdul Latheef", "UPDATED", `Tech: ${db.technologies[idx].name}`);
        return db.technologies[idx];
      }
      if (collection === "team") {
        const idx = db.team.findIndex((m) => String(m.id) === String(id));
        if (idx === -1) return null;
        const curr = db.team[idx];
        db.team[idx] = {
          ...curr,
          name: String(item.name ?? curr.name),
          role: String(item.role ?? curr.role),
          bio: String(item.bio ?? curr.bio),
          photo: String(item.photo ?? curr.photo),
          social: String(item.social ?? curr.social),
        };
        appendLog(db, "Abdul Latheef", "UPDATED", `Team: ${db.team[idx].name}`);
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
        appendLog(db, "Abdul Manaf", "UPDATED", `FAQ: ${db.faqs[idx].q.slice(0, 32)}`);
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
        appendLog(db, "Abdul Manaf", "UPDATED", `Testimonial: ${db.testimonials[idx].client}`);
        return db.testimonials[idx];
      }
      if (collection === "admins") {
        const idx = db.admins.findIndex((a) => String(a.id) === String(id));
        if (idx === -1) return null;
        const curr = db.admins[idx];
        db.admins[idx] = {
          ...curr,
          name: String(item.name ?? curr.name),
          email: String(item.email ?? curr.email),
          role: String(item.role ?? curr.role).toUpperCase(),
          permissions: String(item.permissions ?? curr.permissions),
        };
        appendLog(db, "Abdul Latheef", "UPDATED", `Admin: ${db.admins[idx].email}`);
        return db.admins[idx];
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

  await updateCmsDb((db) => {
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
    } else if (collection === "admins") {
      db.admins = db.admins.filter((a) => String(a.id) !== id);
    }
    appendLog(db, "Abdul Latheef", "DELETED", `${collection} #${id}`);
  });

  revalidatePath("/");
  revalidatePath("/about");
  return NextResponse.json({ ok: true });
}
