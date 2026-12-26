import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TOPICS } from "@/lib/sc1002/topics";
import { Lesson } from "./Lesson";

// Every topic is pre-rendered from generateStaticParams, so reading params up front is fine.
export const instant = false;

export function generateStaticParams() {
  return TOPICS.map((t) => ({ topic: t.id }));
}

export async function generateMetadata(props: PageProps<"/sc1002/learn/[topic]">): Promise<Metadata> {
  const { topic } = await props.params;
  const t = TOPICS.find((x) => x.id === topic);
  return { title: t ? `${t.name} · SC1002 Learn` : "Learn · SC1002" };
}

export default async function Sc1002TopicPage(props: PageProps<"/sc1002/learn/[topic]">) {
  const { topic } = await props.params;
  const meta = TOPICS.find((x) => x.id === topic);
  if (!meta) notFound();
  return <Lesson key={meta.id} topic={meta.id} />;
}
