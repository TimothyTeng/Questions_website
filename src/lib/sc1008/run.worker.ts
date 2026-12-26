import { runWasm } from "./wasi";

// Runs compiled programs. Kept apart from the compiler worker so an endless loop can be killed
// without reloading Clang.
self.onmessage = (e: MessageEvent<{ id: number; module: WebAssembly.Module; stdin: string }>) => {
  self.postMessage({ id: e.data.id, result: runWasm(e.data.module, e.data.stdin) });
};
self.postMessage({ ready: true });
