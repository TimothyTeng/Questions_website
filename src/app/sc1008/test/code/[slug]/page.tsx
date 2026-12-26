import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PROBLEMS, problemBySlug } from "@/lib/sc1008/bank";
import { Workspace } from "./Workspace";

// Every question is pre-rendered from generateStaticParams, so reading params up front is fine.
export const instant = false;

export function generateStaticParams() {
  return PROBLEMS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: PageProps<"/sc1008/test/code/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  return { title: `${problemBySlug(slug)?.title ?? "Question"} · SC1008 Coding` };
}

export default async function Sc1008ProblemPage(props: PageProps<"/sc1008/test/code/[slug]">) {
  const { slug } = await props.params;
  if (!problemBySlug(slug)) notFound();
  return <Workspace key={slug} slug={slug} />;
}
