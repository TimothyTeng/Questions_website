import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TOPICS, topicById } from "@/lib/leetcode/topics";
import { TopicView } from "./TopicView";

// Every topic is pre-rendered from generateStaticParams, so reading params up front is fine.
export const instant = false;

export function generateStaticParams() {
  return TOPICS.map((t) => ({ topic: t.id }));
}

export async function generateMetadata(props: PageProps<"/leetcode/learn/[topic]">): Promise<Metadata> {
  const { topic } = await props.params;
  const t = topicById(topic);
  return { title: t ? `${t.name} · LeetCode Patterns` : "LeetCode Patterns" };
}

export default async function LeetcodeTopicPage(props: PageProps<"/leetcode/learn/[topic]">) {
  const { topic } = await props.params;
  if (!topicById(topic)) notFound();
  return <TopicView id={topic} />;
}
