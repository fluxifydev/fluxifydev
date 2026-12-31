import type { Metadata } from "next";
import KineticCursor from "@/components/KineticCursor";
import { readCmsDb } from "@/lib/cms-store";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const db = await readCmsDb();
  const title =
    db.settings.siteTitle ||
    "FLUXIFYDEV — Experimental Kinetic Typography Digital Agency";
  const description =
    db.settings.metaDescription ||
    "Creative digital agency in Kerala, India crafting kinetic, high-converting websites for ambitious businesses.";

  return {
    title,
    description,
    icons: {
      icon: "/images/fluxifydev-logo.jpg",
      shortcut: "/images/fluxifydev-logo.jpg",
      apple: "/images/fluxifydev-logo.jpg",
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Bebas+Neue&family=Inter:wght@400;500;600;700&family=Sora:wght@500;600;700&family=Space+Grotesk:wght@500;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-surface text-on-surface font-body antialiased selection:bg-primary selection:text-on-primary overflow-x-hidden">
        <KineticCursor />
        {children}
      </body>
    </html>
  );
}
