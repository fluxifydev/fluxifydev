"use client";

import { useEffect, useState } from "react";

export function KineticRevealObserver() {
  useEffect(() => {
    const reveals = document.querySelectorAll(".kinetic-reveal");
    if (
      "IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08 }
      );
      reveals.forEach((el) => {
        el.classList.add("will-animate");
        observer.observe(el);
      });
      return () => observer.disconnect();
    } else {
      reveals.forEach((el) => el.classList.add("is-visible"));
    }
  }, []);

  return null;
}

export function SplitKineticWord({ text }: { text: string }) {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setReduced(true);
    }
  }, []);

  if (reduced) {
    return <>{text}</>;
  }

  return (
    <>
      {text.split("").map((char, idx) => (
        <span
          key={`${char}-${idx}`}
          className="char-span"
          style={{ animationDelay: `${40 + idx * 25}ms` }}
        >
          {char === " " ? "\u00A0" : char}
        </span>
      ))}
    </>
  );
}
