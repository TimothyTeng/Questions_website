import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { problemBySlug, VERILOG_PROBLEMS } from "@/data/sc1005/code";
import { VerilogWorkspace } from "@/components/sc1005/VerilogWorkspace";

// Every problem is pre-rendered from generateStaticParams, so reading params up front is fine.
export const instant = false;

export function generateStaticParams() {
  return VERILOG_PROBLEMS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: PageProps<"/sc1005/code/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  return { title: `${problemBySlug(slug)?.title ?? "Problem"} · SC1005 Verilog` };
}

export default async function VerilogProblemPage(props: PageProps<"/sc1005/code/[slug]">) {
  const { slug } = await props.params;
  const problem = problemBySlug(slug);
  if (!problem) notFound();
  return <VerilogWorkspace key={problem.slug} problem={problem} />;
}
