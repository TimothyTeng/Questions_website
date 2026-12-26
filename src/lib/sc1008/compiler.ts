"use client";

import { useSyncExternalStore } from "react";
import { CLANG_URL, clangArgs, sourceName } from "./toolchain";
import type { Lang } from "./types";
import type { RunResult } from "./wasi";

// One compiler worker and one runner worker for the whole tab. A program that exceeds its time limit
// only costs the runner, which is restarted.

export type CcStatus = { state: "idle" | "loading" | "ready" | "error"; progress?: number; error?: string };

let status: CcStatus = { state: "idle" };
const listeners = new Set<() => void>();
const setStatus = (s: CcStatus) => {
  status = s;
  listeners.forEach((l) => l());
};

export interface Compiled {
  module: WebAssembly.Module | null;
  /** Compiler errors and warnings. */
  log: string;
}

let cc: Worker | null = null;
let ready: Promise<void> | null = null;
let nextId = 1;
const compiling = new Map<number, (c: Compiled) => void>();

/** Start loading Clang (call when an editor mounts). */
export function preloadCompiler(): Promise<void> {
  if (ready) return ready;
  setStatus({ state: "loading", progress: 0 });
  const w = new Worker("/sc1008/cc-worker.js", { type: "module" });
  cc = w;
  ready = new Promise<void>((resolve, reject) => {
    const fail = (error: string) => {
      setStatus({ state: "error", error });
      w.terminate();
      ready = null;
      reject(new Error(error));
    };
    w.onmessage = (e) => {
      const m = e.data;
      if (m.type === "progress") setStatus({ state: "loading", progress: m.value });
      else if (m.type === "ready") {
        setStatus({ state: "ready" });
        resolve();
      } else if (m.type === "init-error") fail(m.error);
      else {
        compiling.get(m.id)?.({ module: m.module, log: m.log });
        compiling.delete(m.id);
      }
    };
    w.onerror = (e) => fail(e.message || "The compiler could not start");
    w.postMessage({ type: "init", url: CLANG_URL });
  });
  return ready;
}

export async function compile(lang: Lang, code: string): Promise<Compiled> {
  await preloadCompiler();
  return new Promise((resolve) => {
    const id = nextId++;
    compiling.set(id, resolve);
    cc!.postMessage({ type: "compile", id, name: sourceName(lang), args: clangArgs(lang), code });
  });
}

let runner: Promise<Worker> | null = null;
function getRunner(): Promise<Worker> {
  runner ??= new Promise((resolve, reject) => {
    const w = new Worker(new URL("./run.worker.ts", import.meta.url), { type: "module" });
    w.onmessage = () => resolve(w);
    w.onerror = (e) => {
      runner = null;
      reject(new Error(e.message || "The program runner could not start"));
    };
  });
  return runner;
}

let queue: Promise<unknown> = Promise.resolve();

export function run(module: WebAssembly.Module, stdin: string, timeoutMs = 3000): Promise<RunResult> {
  const p = queue.then(async () => {
    const w = await getRunner();
    return new Promise<RunResult>((resolve) => {
      const timer = setTimeout(() => {
        w.terminate();
        runner = null;
        resolve({ stdout: "", stderr: "", error: `Stopped after ${timeoutMs / 1000} s. Is there a loop that never ends?`, ms: timeoutMs, timedOut: true });
      }, timeoutMs);
      w.onmessage = (e) => {
        clearTimeout(timer);
        resolve(e.data.result);
      };
      w.postMessage({ id: 0, module, stdin });
    });
  });
  queue = p.catch(() => {});
  return p;
}

export function useCompilerStatus(): CcStatus {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => status,
    () => status,
  );
}
