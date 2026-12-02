"use client";

import { usePathname } from "next/navigation";

// The /tv/ channel is full-screen with its own top bar, so the site chrome steps aside there.
export function HideOnTv({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  if (pathname.replace(/^\/phindi-ngcobo/, "").startsWith("/tv")) return null;
  return <>{children}</>;
}
