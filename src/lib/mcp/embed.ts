// Local sentence embeddings (bge-small-en-v1.5, 384-d, int8) via transformers.js. Used both by the
// ingest script and, at query time, by the MCP route on Vercel. No API keys or rate limits.

import type { FeatureExtractionPipeline } from "@huggingface/transformers";

export const EMBED_MODEL = "Xenova/bge-small-en-v1.5";
export const EMBED_DIM = 384;
/** bge wants this prefix on queries (not on passages). */
const QUERY_PREFIX = "Represent this sentence for searching relevant passages: ";

let extractor: Promise<FeatureExtractionPipeline> | null = null;

function load(): Promise<FeatureExtractionPipeline> {
  extractor ??= (async () => {
    const { env, pipeline } = await import("@huggingface/transformers");
    // Serverless file systems are read-only except /tmp.
    if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) env.cacheDir = "/tmp/hf";
    return (await pipeline("feature-extraction", EMBED_MODEL, { dtype: "q8" })) as FeatureExtractionPipeline;
  })().catch((e) => {
    extractor = null; // retry on the next call
    throw e;
  });
  return extractor;
}

async function run(texts: string[]): Promise<number[][]> {
  const ex = await load();
  const out = await ex(texts, { pooling: "cls", normalize: true });
  return out.tolist() as number[][];
}

/** Embed passages (notes chunks) in batches. */
export async function embedPassages(texts: string[], batch = 16, onProgress?: (done: number) => void): Promise<number[][]> {
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += batch) {
    out.push(...(await run(texts.slice(i, i + batch))));
    onProgress?.(Math.min(i + batch, texts.length));
  }
  return out;
}

/** Embed a search query, giving up after `timeoutMs` (cold starts download the model). */
export async function embedQuery(q: string, timeoutMs = 9000): Promise<number[]> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`embedding timed out after ${timeoutMs} ms`)), timeoutMs);
  });
  try {
    const [v] = await Promise.race([run([QUERY_PREFIX + q]), timeout]);
    return v;
  } finally {
    clearTimeout(timer);
  }
}

export const toVectorLiteral = (v: number[]) => `[${v.map((x) => x.toFixed(6)).join(",")}]`;
