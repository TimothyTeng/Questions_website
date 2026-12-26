import type { Lang, Rule } from "./types";

// Clang compiled to WebAssembly (YoWASP), loaded from jsDelivr: about 20 MB compressed on first use,
// then served from the browser cache. Keep the version equal to the devDependency in package.json,
// which scripts/check-sc1008.ts uses.
export const CLANG_VERSION = "22.0.0-git20695-13";
export const CLANG_URL = `https://cdn.jsdelivr.net/npm/@yowasp/clang@${CLANG_VERSION}/gen/bundle.js`;

export const sourceName = (lang: Lang) => (lang === "c" ? "main.c" : "main.cpp");

export function clangArgs(lang: Lang): string[] {
  return [
    lang === "c" ? "clang" : "clang++",
    lang === "c" ? "-std=gnu17" : "-std=gnu++17",
    "-Wall",
    "-Wno-parentheses", // NTU's own templates use if (p = strchr(...))
    "-fno-color-diagnostics",
    // WebAssembly would let NULL be read silently, so ask for the crash a real machine gives.
    "-fsanitize=null,array-bounds,return",
    "-fsanitize-trap=all",
    ...(lang === "cpp" ? ["-fno-exceptions"] : []),
    sourceName(lang),
    "-o",
    "a.wasm",
  ];
}

export interface Diagnostic {
  line: number;
  col: number;
  severity: "error" | "warning";
  message: string;
}

export function parseDiagnostics(text: string): Diagnostic[] {
  return [...text.matchAll(/^main\.c(?:pp)?:(\d+):(\d+): (?:fatal )?(error|warning): (.*)$/gm)].map((m) => ({
    line: Number(m[1]),
    col: Number(m[2]),
    severity: m[3] as Diagnostic["severity"],
    message: m[4],
  }));
}

/** First broken rule's message, or null. Comments and string contents are ignored. */
export function brokenRule(code: string, rules: Rule[] | undefined): string | null {
  const src = code.replace(/"(?:\\.|[^"\\\n])*"|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (m) => (m[0] === '"' ? '""' : " "));
  return rules?.find((r) => r.re.test(src) === !!r.not)?.msg ?? null;
}
