import { memo } from "react";

// Tiny Python highlighter for templates and the step-through code panels.

const KEYWORDS = new Set(
  "def return if elif else for while in not and or is None True False class import from as with lambda yield break continue pass try except finally raise global nonlocal del assert".split(" "),
);
const BUILTINS = new Set(
  "len range enumerate min max sum sorted list dict set tuple heapq deque defaultdict Counter float int str abs zip print bisect_left bisect_right bisect any all reversed map ord chr self inf cache lru_cache heappush heappop heapify isinstance divmod pow".split(
    " ",
  ),
);

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function highlightPy(line: string): string {
  const re = /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)|([\s\S])/g;
  let out = "";
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    if (m[1]) out += `<span class="py-c">${esc(m[1])}</span>`;
    else if (m[2]) out += `<span class="py-s">${esc(m[2])}</span>`;
    else if (m[3]) out += `<span class="py-n">${m[3]}</span>`;
    else if (m[4]) {
      const w = m[4];
      if (KEYWORDS.has(w)) out += `<span class="py-k">${w}</span>`;
      else if (BUILTINS.has(w)) out += `<span class="py-b">${w}</span>`;
      else if (line.slice(re.lastIndex).startsWith("(")) out += `<span class="py-f">${w}</span>`;
      else out += w;
    } else out += esc(m[5]);
  }
  return out;
}

/** A highlighted Python block. */
export const PyBlock = memo(function PyBlock({ code, title }: { code: string; title?: string }) {
  const html = code
    .replace(/\n$/, "")
    .split("\n")
    .map((l) => highlightPy(l))
    .join("\n");
  return (
    <div>
      {title && <div className="sample-label">{title}</div>}
      <pre className="code" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
});

/** Code with the current line(s) highlighted (1-based), for step-through visuals. */
export function CodePanel({ code, active }: { code: string; active?: number | number[] }) {
  const on = new Set(active === undefined ? [] : Array.isArray(active) ? active : [active]);
  const lines = code.replace(/\n$/, "").split("\n");
  return (
    <pre className="code lc-codepanel">
      {lines.map((l, i) => (
        <div key={i} className={`lc-line ${on.has(i + 1) ? "on" : ""}`}>
          <span className="lc-ln">{i + 1}</span>
          <span dangerouslySetInnerHTML={{ __html: highlightPy(l) || " " }} />
        </div>
      ))}
    </pre>
  );
}
