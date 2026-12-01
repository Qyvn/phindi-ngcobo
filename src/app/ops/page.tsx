import type { Metadata } from "next";
import { OpsBoard } from "@/components/ops-board";

export const metadata: Metadata = {
  title: "Client book",
  robots: { index: false, follow: false },
};

export default function OpsPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">
      <OpsBoard />
    </div>
  );
}
