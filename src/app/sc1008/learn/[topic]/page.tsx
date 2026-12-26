import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TOPICS } from "@/lib/sc1008/topics";
import { Lesson } from "./Lesson";

// Every lesson is pre-rendered from generateStaticParams, so reading params up front is fine.
export const instant = false;

export function generateStaticParams() {
  return TOPICS.map((t) => ({ topic: t.id }));
}

export async function generateMetadata(props: PageProps<"/sc1008/learn/[topic]">): Promise<Metadata> {
  const { topic } = await props.params;
  const t = TOPICS.find((x) => x.id === topic);
  return { title: t ? `${t.name} · SC1008 Learn` : "Learn · SC1008" };
}

export default async function Sc1008LessonPage(props: PageProps<"/sc1008/learn/[topic]">) {
  const { topic } = await props.params;
  const meta = TOPICS.find((x) => x.id === topic);
  if (!meta) notFound();
  return <Lesson key={meta.id} topic={meta.id} />;
}
