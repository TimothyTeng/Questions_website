import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PROBLEMS } from "@/data/sc1002";
import { Workspace } from "./Workspace";

// Every problem is pre-rendered from generateStaticParams, so reading params up front is fine.
export const instant = false;

export function generateStaticParams() {
  return PROBLEMS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: PageProps<"/sc1002/test/code/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  return { title: `${PROBLEMS.find((p) => p.slug === slug)?.title ?? "Question"} · SC1002 Coding` };
}

export default async function Sc1002ProblemPage(props: PageProps<"/sc1002/test/code/[slug]">) {
  const { slug } = await props.params;
  const problem = PROBLEMS.find((p) => p.slug === slug);
  if (!problem) notFound();
  return <Workspace key={problem.slug} problem={problem} />;
}
