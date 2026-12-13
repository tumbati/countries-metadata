import { readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { defineConfig } from "tsup";

const generatedFlags = "generated/flags";

const flagEntries = Object.fromEntries(
  readdirSync(generatedFlags).flatMap((ratio) =>
    readdirSync(join(generatedFlags, ratio)).map((file) => {
      const name = `flags/${ratio}/${basename(file, ".ts")}`;
      return [name, join(generatedFlags, ratio, file)];
    }),
  ),
);

export default defineConfig({
  entry: {
    index: "src/index.ts",
    element: "src/element.ts",
    ...flagEntries,
  },
  format: ["cjs", "esm"],
  target: "es2022",
  dts: true,
  splitting: true,
  sourcemap: false,
  clean: true,
  publicDir: "generated/public",
});
