import type { Metadata } from "next";
import heroPhoto from "@/assets/phindi-yellow-coat.jpg";
import { TvChannel } from "@/components/tv-channel";

export const metadata: Metadata = {
  title: "TV",
  description: "Phindi Ngcobo TV: teaching, prayer and counselling conversations for members. Watch the free trailer.",
};

export default function TvPage() {
  return <TvChannel heroSrc={heroPhoto.src} />;
}
