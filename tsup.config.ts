import fs from "node:fs/promises";
import path from "node:path";
import { defineConfig, type Options } from "tsup";

export default defineConfig((): Options => {
  return {
    entry: ["src/index.ts"],
    outDir: "dist",
    format: ["esm"],
    dts: false,
    clean: true,
    target: "esnext",
    sourcemap: true,
    treeshake: true,
    splitting: false,
    outExtension(): { js: string } {
      return {
        js: ".mjs",
      };
    },
    async onSuccess(): Promise<void> {
      const dtsPath = path.resolve("dist/index.d.ts");
      const dtsContent =
        'declare const plugin: import("@oxlint/plugins").Plugin;\nexport default plugin;\n';
      await fs.writeFile(dtsPath, dtsContent, "utf8");
    },
  };
});
