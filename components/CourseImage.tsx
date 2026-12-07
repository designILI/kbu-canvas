"use client";
// A course's picture: the one the teaching team chose (card or banner), or the course's mountain band.
import { useRunEdits } from "@/lib/edits";
import { imageUrl } from "@/lib/media";
import type { Course } from "@/lib/types";
import MountainBand from "./MountainBand";

export default function CourseImage({
  course,
  kind,
  className = "",
  sky,
  palette,
  fallback = true,
}: {
  course: Course;
  kind: "card" | "banner";
  className?: string;
  sky?: string;
  palette?: number;
  /** Show the mountain band when no picture was chosen (default). */
  fallback?: boolean;
}) {
  const images = useRunEdits(course.id)?.images;
  const src = imageUrl(kind === "card" ? (images?.card ?? images?.banner) : images?.banner);
  if (!src) return fallback ? <MountainBand palette={palette ?? course.palette} sky={sky} className={className} /> : null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" className={`object-cover ${className}`} />;
}
