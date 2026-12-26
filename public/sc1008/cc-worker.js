// Module worker that compiles C/C++ with Clang (WebAssembly). Started by src/lib/sc1008/compiler.ts,
// which sends the bundle URL and the exact clang arguments.
let clang = null;

self.onmessage = async (e) => {
  const m = e.data;
  if (m.type === "init") {
    try {
      const fetchProgress = ({ doneLength, totalLength }) => self.postMessage({ type: "progress", value: totalLength ? doneLength / totalLength : 0 });
      const mod = await import(m.url);
      clang = mod.runClang;
      await clang(null, {}, { fetchProgress });
      self.postMessage({ type: "ready" });
    } catch (err) {
      self.postMessage({ type: "init-error", error: String(err?.message ?? err) });
    }
    return;
  }
  let log = "";
  const dec = new TextDecoder();
  const sink = (b) => {
    if (b) log += dec.decode(b, { stream: true });
  };
  try {
    const out = await clang(m.args, { [m.name]: m.code }, { stdout: sink, stderr: sink });
    self.postMessage({ type: "done", id: m.id, module: await WebAssembly.compile(out["a.wasm"]), log });
  } catch (err) {
    self.postMessage({ type: "done", id: m.id, module: null, log: log || String(err?.message ?? err) });
  }
};
