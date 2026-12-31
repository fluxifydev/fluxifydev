"use client";

import { getFirebaseAuth, isFirebaseConfigured } from "./firebase";

let cachedActorName = "";

export function setAdminActorName(name: string): void {
  cachedActorName = name.trim();
}

export async function getAdminIdToken(): Promise<string | null> {
  if (!isFirebaseConfigured) return null;
  try {
    const user = getFirebaseAuth().currentUser;
    if (!user) return null;
    return await user.getIdToken();
  } catch {
    return null;
  }
}

export async function adminFetch(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers);
  if (isFirebaseConfigured) {
    try {
      const user = getFirebaseAuth().currentUser;
      if (user) {
        const token = await user.getIdToken();
        if (token && !headers.has("Authorization")) {
          headers.set("Authorization", `Bearer ${token}`);
        }
        if (user.email && !headers.has("x-admin-email")) {
          headers.set("x-admin-email", user.email);
        }
        const actorName = cachedActorName || user.displayName || user.email?.split("@")[0] || "";
        if (actorName && !headers.has("x-admin-name")) {
          headers.set("x-admin-name", actorName);
        }
      }
    } catch {
      // Ignore if auth unavailable
    }
  }
  return fetch(input, { ...init, headers });
}
