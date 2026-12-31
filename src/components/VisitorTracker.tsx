"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { logFirebasePageView } from "@/lib/firebase";

export default function VisitorTracker() {
  const pathname = usePathname();
  const lastPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    if (lastPathRef.current === pathname) return;
    lastPathRef.current = pathname;

    logFirebasePageView(pathname).catch(() => undefined);

    fetch("/api/analytics/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
      keepalive: true,
    }).catch(() => undefined);
  }, [pathname]);

  return null;
}
