"use client";

import { useState } from "react";
import { shareMessage, type PublicVerse } from "@/lib/verse-client";
import { cn } from "@/lib/utils";

export function VerseShare({ verse, dark = false }: { verse: PublicVerse; dark?: boolean }) {
  const [status, setStatus] = useState("");
  const url = typeof window !== "undefined" ? `${window.location.origin}/verse/` : "/verse/";
  const message = shareMessage(verse, url);
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(message)}`;

  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: `Verse of the day: ${verse.ref}`, text: message });
      } catch {
        /* closed the share sheet */
      }
      return;
    }
    window.open(whatsapp, "_blank", "noopener,noreferrer");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setStatus("Copied. Paste it anywhere to share.");
    } catch {
      setStatus("Could not copy on this device.");
    }
  }

  const secondary = dark
    ? "border border-gold-bright/60 bg-transparent text-[#f7f1e6] hover:bg-white/10"
    : "border border-border bg-background text-night hover:bg-accent";

  return (
    <div>
      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={share}
          className={cn(
            "inline-flex h-12 items-center justify-center px-6 text-base font-semibold",
            dark ? "bg-gold-bright text-deep hover:bg-gold-bright/90" : "bg-night text-[#f7f1e6] hover:bg-night/90",
          )}
        >
          Share this verse
        </button>
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className={cn("inline-flex h-12 items-center justify-center px-6 text-base", secondary)}
        >
          Send on WhatsApp
        </a>
        <button type="button" onClick={copy} className={cn("inline-flex h-12 items-center justify-center px-6 text-base", secondary)}>
          Copy
        </button>
      </div>
      <p className={cn("mt-3 min-h-5 text-sm", dark ? "text-gold-soft" : "text-muted-foreground")} aria-live="polite">
        {status}
      </p>
    </div>
  );
}
