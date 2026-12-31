"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export default function KineticCursor() {
  const pathname = usePathname();
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    cursor.classList.remove("is-hovering");

    const syncHoverState = (target: Element | null) => {
      if (target?.closest('a, button, summary, [role="button"]')) {
        cursor.classList.add("is-hovering");
      } else {
        cursor.classList.remove("is-hovering");
      }
    };

    const onMove = (e: MouseEvent) => {
      cursor.classList.add("is-active");
      cursor.style.left = `${e.clientX}px`;
      cursor.style.top = `${e.clientY}px`;
      syncHoverState(e.target as Element | null);
    };

    const onClick = (e: MouseEvent) => {
      requestAnimationFrame(() => {
        syncHoverState(document.elementFromPoint(e.clientX, e.clientY));
      });
    };

    const onLeave = () => {
      cursor.classList.remove("is-active", "is-hovering");
    };

    document.addEventListener("mousemove", onMove);
    document.addEventListener("click", onClick);
    document.addEventListener("mouseleave", onLeave);

    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("click", onClick);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [pathname]);

  return (
    <div
      ref={cursorRef}
      id="kinetic-cursor"
      className="kinetic-cursor"
      aria-hidden="true"
    />
  );
}
