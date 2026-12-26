// Runs a compiled C/C++ program (WASI command module) with a string as stdin. Shared by the browser
// worker (run.worker.ts) and scripts/check-sc1008.ts, so answers are checked exactly as the site runs them.

export interface RunResult {
  stdout: string;
  stderr: string;
  /** Why the program stopped abnormally, in words. */
  error: string | null;
  ms: number;
  timedOut?: boolean;
}

/** Max captured output per stream, in bytes. */
const OUTPUT_LIMIT = 200_000;

class Exit extends Error {
  constructor(public code: number) {
    super("exit");
  }
}
class OutputLimit extends Error {}

function explain(e: unknown): string {
  const m = String((e as Error)?.message ?? e);
  if (e instanceof OutputLimit) return "Stopped: too much output. Is there a loop that never ends?";
  if (/divide by zero/i.test(m)) return "Crashed: division (or %) by zero.";
  if (e instanceof RangeError || /call stack/i.test(m)) return "Crashed: stack overflow. A recursive function probably never reaches its base case.";
  if (/out of bounds/i.test(m)) return "Crashed: invalid memory access (segmentation fault). Check for bad pointers, a missing & in scanf, or endless recursion.";
  if (/unreachable/i.test(m)) return "Crashed: a run-time check failed. Usual causes: dereferencing NULL, an array index out of range, or a non-void function that ends without returning a value.";
  return `Crashed: ${m}`;
}

export function runWasm(module: WebAssembly.Module, stdin: string): RunResult {
  const input = new TextEncoder().encode(stdin);
  let pos = 0;
  const chunks: Record<number, Uint8Array[]> = { 1: [], 2: [] };
  const size: Record<number, number> = { 1: 0, 2: 0 };
  let memory: WebAssembly.Memory;
  const view = () => new DataView(memory.buffer);
  const bytes = () => new Uint8Array(memory.buffer);
  const OK = 0;
  const BADF = 8;

  const impl: Record<string, (...a: number[]) => number> = {
    fd_write(fd, iovs, n, out) {
      if (fd !== 1 && fd !== 2) return BADF;
      const v = view();
      let total = 0;
      for (let i = 0; i < n; i++) {
        const p = v.getUint32(iovs + 8 * i, true);
        const len = v.getUint32(iovs + 8 * i + 4, true);
        chunks[fd].push(bytes().slice(p, p + len));
        total += len;
      }
      v.setUint32(out, total, true);
      size[fd] += total;
      if (size[fd] > OUTPUT_LIMIT) throw new OutputLimit();
      return OK;
    },
    fd_read(fd, iovs, n, out) {
      if (fd !== 0) return BADF;
      const v = view();
      let total = 0;
      for (let i = 0; i < n; i++) {
        const p = v.getUint32(iovs + 8 * i, true);
        const part = input.subarray(pos, pos + v.getUint32(iovs + 8 * i + 4, true));
        bytes().set(part, p);
        pos += part.length;
        total += part.length;
      }
      v.setUint32(out, total, true);
      return OK;
    },
    fd_fdstat_get(fd, buf) {
      if (fd > 2) return BADF;
      const v = view();
      for (let i = 0; i < 24; i += 4) v.setUint32(buf + i, 0, true);
      v.setUint8(buf, 2); // character device, so stdout is line-buffered like a terminal
      v.setUint32(buf + 8, fd === 0 ? 2 : 64, true); // fd_read / fd_write only (no seek)
      return OK;
    },
    fd_close: () => OK,
    fd_seek: () => 70, // ESPIPE
    fd_prestat_get: () => BADF,
    environ_sizes_get(a, b) {
      view().setUint32(a, 0, true);
      view().setUint32(b, 0, true);
      return OK;
    },
    environ_get: () => OK,
    args_sizes_get(a, b) {
      view().setUint32(a, 0, true);
      view().setUint32(b, 0, true);
      return OK;
    },
    args_get: () => OK,
    random_get(p, n) {
      crypto.getRandomValues(bytes().subarray(p, p + n));
      return OK;
    },
    proc_exit(code) {
      throw new Exit(code);
    },
  };
  const wasi: Record<string, unknown> = {
    ...impl,
    clock_time_get(_id: number, _precision: bigint, out: number) {
      view().setBigUint64(out, BigInt(Date.now()) * BigInt(1_000_000), true);
      return OK;
    },
  };
  for (const i of WebAssembly.Module.imports(module)) wasi[i.name] ??= () => 52; // ENOSYS

  let error: string | null = null;
  const t0 = performance.now();
  try {
    const inst = new WebAssembly.Instance(module, { wasi_snapshot_preview1: wasi as WebAssembly.ModuleImports });
    memory = inst.exports.memory as WebAssembly.Memory;
    (inst.exports._start as () => void)();
  } catch (e) {
    // main() may return any value; only crashes count as errors.
    if (!(e instanceof Exit)) error = explain(e);
  }
  const ms = performance.now() - t0;
  const text = (fd: number) => {
    const all = new Uint8Array(chunks[fd].reduce((s, c) => s + c.length, 0));
    let o = 0;
    for (const c of chunks[fd]) {
      all.set(c, o);
      o += c.length;
    }
    return new TextDecoder().decode(all);
  };
  return { stdout: text(1), stderr: text(2), error, ms };
}
