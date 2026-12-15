import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The study MCP (/mcp) embeds search queries locally with transformers.js + onnxruntime-node.
  serverExternalPackages: ["@huggingface/transformers", "onnxruntime-node"],
  // transformers.js loads onnxruntime-node through createRequire, which tracing can miss.
  outputFileTracingIncludes: {
    "/mcp": ["./node_modules/onnxruntime-node/dist/**/*", "./node_modules/onnxruntime-node/package.json", "./node_modules/onnxruntime-node/bin/napi-v*/linux/x64/**/*", "./node_modules/onnxruntime-common/**/*"],
  },
  // Keep the function under Vercel's size limit: only the linux-x64 native runtime is needed, and
  // onnxruntime-web is already bundled inside transformers.js.
  outputFileTracingExcludes: {
    "/*": [
      "./node_modules/onnxruntime-node/bin/napi-v*/darwin/**/*",
      "./node_modules/onnxruntime-node/bin/napi-v*/win32/**/*",
      "./node_modules/onnxruntime-node/bin/napi-v*/linux/arm64/**/*",
      "./node_modules/onnxruntime-web/**/*",
    ],
  },
  // The OAuth sign-in and consent pages must not be framed (clickjacking).
  headers() {
    return [{ source: "/auth/:path*", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'none'" }] }];
  },
  // Linear algebra used to live at the top level; it is now the /sc1004 course tab.
  redirects() {
    return [
      { source: "/learn", destination: "/sc1004/learn", permanent: true },
      { source: "/learn/:topic", destination: "/sc1004/learn/:topic", permanent: true },
      { source: "/practice", destination: "/sc1004/practice", permanent: true },
    ];
  },
};

export default nextConfig;
