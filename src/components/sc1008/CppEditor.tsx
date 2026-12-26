"use client";

import Editor, { type Monaco } from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import { useEffect, useRef } from "react";
import type { Diagnostic } from "@/lib/sc1008/toolchain";
import type { Lang } from "@/lib/sc1008/types";

/** Monaco for C / C++, with the compiler's errors and warnings underlined. */
export function CppEditor({ value, onChange, lang, dark, diagnostics }: { value: string; onChange: (v: string) => void; lang: Lang; dark: boolean; diagnostics: Diagnostic[] }) {
  const ref = useRef<{ ed: editor.IStandaloneCodeEditor; monaco: Monaco } | null>(null);

  const mark = (list: Diagnostic[]) => {
    const model = ref.current?.ed.getModel();
    if (!ref.current || !model) return;
    const { monaco } = ref.current;
    monaco.editor.setModelMarkers(
      model,
      "clang",
      list
        .filter((d) => d.line <= model.getLineCount())
        .map((d) => {
          const word = model.getWordAtPosition({ lineNumber: d.line, column: d.col });
          return {
            startLineNumber: d.line,
            endLineNumber: d.line,
            startColumn: d.col,
            endColumn: word ? word.endColumn : d.col + 1,
            message: d.message,
            severity: d.severity === "error" ? monaco.MarkerSeverity.Error : monaco.MarkerSeverity.Warning,
          };
        }),
    );
  };

  useEffect(() => mark(diagnostics), [diagnostics]);

  return (
    <Editor
      height="100%"
      language={lang}
      value={value}
      onChange={(v) => onChange(v ?? "")}
      theme={dark ? "vs-dark" : "vs"}
      onMount={(ed, monaco) => {
        ref.current = { ed, monaco };
        mark(diagnostics);
      }}
      loading={<div className="muted small" style={{ padding: 12 }}>Loading editor…</div>}
      options={{
        fontSize: 14,
        fontFamily: "var(--font-geist-mono), Consolas, monospace",
        minimap: { enabled: false },
        automaticLayout: true,
        tabSize: 4,
        insertSpaces: true,
        scrollBeyondLastLine: false,
        // Let the page scroll when the editor has nothing more to scroll.
        scrollbar: { alwaysConsumeMouseWheel: false },
        padding: { top: 8, bottom: 8 },
        fixedOverflowWidgets: true,
      }}
    />
  );
}
