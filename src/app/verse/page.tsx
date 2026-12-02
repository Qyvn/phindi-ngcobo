import type { Metadata } from "next";
import { VersePage } from "@/components/verse-page";

export const metadata: Metadata = {
  title: "Verse of the day",
  description: "Today's Bible verse with a short word of encouragement from Phindi Ngcobo. Share it with someone who needs it.",
};

export default function Page() {
  return <VersePage />;
}
