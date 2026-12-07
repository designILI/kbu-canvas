import type { Metadata } from "next";
import TaHome from "@/components/ta/TaHome";
import { allCourses } from "@/lib/mock/data";
import { outlineFor } from "@/lib/mock/courseContent";

export const metadata: Metadata = { title: "Teaching Assistant" };

/** Prototype: the TA's courses (every course with an outline, across batches). */
export default function TaPage() {
  const runs = allCourses().filter(({ course }) => outlineFor(course));
  return <TaHome runs={runs} />;
}
