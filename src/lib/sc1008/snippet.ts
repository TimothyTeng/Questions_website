import type { Lang } from "./types";

/**
 * Quiz snippets leave out the #includes, and main() when the snippet is only statements.
 * This is the full program that is compiled to check them, and what "Run it" opens.
 */
export function fullProgram(lang: Lang, code: string): string {
  const head =
    lang === "c"
      ? "#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n#include <ctype.h>\n"
      : "#include <iostream>\n#include <string>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n";
  if (/\bmain\s*\(/.test(code)) return `${head}\n${code}\n`;
  return `${head}\nint main()\n{\n${code.replace(/^(?=.)/gm, "    ")}\n    return 0;\n}\n`;
}
