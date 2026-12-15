"use client";

import Editor, { type Monaco } from "@monaco-editor/react";
import type { Position, editor } from "monaco-editor";
import { useEffect, useRef } from "react";
import type { Diag } from "@/lib/sc1005/verilog/sim";

// Monaco with Verilog highlighting, course-style snippets, and compiler errors/warnings shown as squiggles.

const LANG = "sc-verilog";
const KEYWORDS =
  "module endmodule input output inout wire reg integer parameter localparam assign always initial begin end if else case endcase default posedge negedge or for and nand nor xor xnor not buf".split(" ");

const SNIPPETS: [string, string, string][] = [
  ["module", "module ${1:name} (input ${2:a}, ${3:b},\n${4:          }output ${5:y});\n\t$0\nendmodule", "module with ANSI ports"],
  ["modparam", "module ${1:name} #(parameter ${2:WIDTH} = ${3:8}) (\n\tinput clk, rst,\n\toutput reg [${2:WIDTH}-1:0] ${4:q});\n\t$0\nendmodule", "parameterised module"],
  ["assign", "assign ${1:y} = ${2:expr};", "continuous assignment"],
  ["alwayscomb", "always @* begin\n\t$0\nend", "combinational always block"],
  ["alwaysff", "always @(posedge ${1:clk}) begin\n\tif (${2:rst})\n\t\t${3:q} <= 0;\n\telse\n\t\t$0\nend", "clocked always block, synchronous reset"],
  ["alwaysasync", "always @(posedge ${1:clk} or negedge ${2:rst_n}) begin\n\tif (!${2:rst_n})\n\t\t${3:q} <= 0;\n\telse\n\t\t$0\nend", "clocked always block, asynchronous active-low reset"],
  ["ifelse", "if (${1:cond}) begin\n\t$2\nend\nelse begin\n\t$0\nend", "if / else"],
  ["case", "case (${1:sel})\n\t${2:2'b00}: $3\n\tdefault: $0\nendcase", "case statement"],
  ["inst", "${1:module} ${2:U1} (.${3:port}(${4:signal}));", "named instantiation"],
];

let registered = false;

function registerVerilog(monaco: Monaco) {
  if (registered) return;
  registered = true;
  monaco.languages.register({ id: LANG });
  monaco.languages.setMonarchTokensProvider(LANG, {
    keywords: KEYWORDS,
    tokenizer: {
      root: [
        [/\/\/.*$/, "comment"],
        [/\/\*/, "comment", "@comment"],
        [/\d*\s*'[sS]?[bBoOdDhH]\s*[0-9a-fA-F_xXzZ?]+/, "number"],
        [/\d[\d_]*/, "number"],
        [/\$[A-Za-z_]\w*/, "predefined"],
        [/`\w+/, "annotation"],
        [/[A-Za-z_]\w*/, { cases: { "@keywords": "keyword", "@default": "identifier" } }],
        [/"[^"]*"/, "string"],
        [/[{}()[\]]/, "@brackets"],
        [/[<>=!~&|^+\-*/%?:]+/, "operator"],
      ],
      comment: [
        [/[^/*]+/, "comment"],
        [/\*\//, "comment", "@pop"],
        [/[/*]/, "comment"],
      ],
    },
  });
  monaco.languages.setLanguageConfiguration(LANG, {
    comments: { lineComment: "//", blockComment: ["/*", "*/"] },
    brackets: [
      ["(", ")"],
      ["[", "]"],
      ["{", "}"],
    ],
    autoClosingPairs: [
      { open: "(", close: ")" },
      { open: "[", close: "]" },
      { open: "{", close: "}" },
    ],
    indentationRules: { increaseIndentPattern: /^\s*(begin|case|module)\b.*$/, decreaseIndentPattern: /^\s*(end|endcase|endmodule)\b.*$/ },
  });
  const K = monaco.languages.CompletionItemKind;
  monaco.languages.registerCompletionItemProvider(LANG, {
    provideCompletionItems(model: editor.ITextModel, position: Position) {
      const word = model.getWordUntilPosition(position);
      const range = { startLineNumber: position.lineNumber, endLineNumber: position.lineNumber, startColumn: word.startColumn, endColumn: word.endColumn };
      return {
        suggestions: [
          ...KEYWORDS.map((k) => ({ label: k, kind: K.Keyword, insertText: k, range })),
          ...SNIPPETS.map(([label, body, doc]) => ({
            label,
            kind: K.Snippet,
            insertText: body,
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            documentation: doc,
            detail: doc,
            range,
          })),
        ],
      };
    },
  });
}

export interface EditorApi {
  reveal: (line: number, col?: number) => void;
}

export function VerilogEditor({
  value,
  onChange,
  dark,
  fontSize,
  diags,
  apiRef,
}: {
  value: string;
  onChange: (v: string) => void;
  dark: boolean;
  fontSize: number;
  diags: Diag[];
  apiRef?: React.MutableRefObject<EditorApi | null>;
}) {
  const ed = useRef<editor.IStandaloneCodeEditor | null>(null);
  const mon = useRef<Monaco | null>(null);

  const latest = useRef(diags);

  const applyMarkers = (list: Diag[]) => {
    const model = ed.current?.getModel();
    if (!model || !mon.current) return;
    const S = mon.current.MarkerSeverity;
    mon.current.editor.setModelMarkers(
      model,
      "verilog",
      list.map((d) => ({
        severity: d.severity === "error" ? S.Error : S.Warning,
        message: d.message,
        startLineNumber: d.line,
        startColumn: d.col,
        endLineNumber: d.line,
        endColumn: Math.max(d.end, d.col + 1),
      })),
    );
  };

  useEffect(() => {
    latest.current = diags;
    applyMarkers(diags);
  }, [diags]);

  return (
    <Editor
      height="100%"
      language={LANG}
      value={value}
      onChange={(v) => onChange(v ?? "")}
      theme={dark ? "vs-dark" : "vs"}
      beforeMount={registerVerilog}
      onMount={(e, m) => {
        ed.current = e;
        mon.current = m;
        applyMarkers(latest.current);
        if (apiRef)
          apiRef.current = {
            reveal: (line, col = 1) => {
              e.revealLineInCenter(line);
              e.setPosition({ lineNumber: line, column: col });
              e.focus();
            },
          };
      }}
      loading={<div className="muted small" style={{ padding: 12 }}>Loading editor…</div>}
      options={{
        fontSize,
        fontFamily: "var(--font-geist-mono), Consolas, monospace",
        minimap: { enabled: false },
        automaticLayout: true,
        tabSize: 2,
        insertSpaces: true,
        scrollBeyondLastLine: false,
        wordBasedSuggestions: "currentDocument",
        quickSuggestions: { other: true, comments: false, strings: false },
        renderLineHighlight: "line",
        padding: { top: 8 },
      }}
    />
  );
}
