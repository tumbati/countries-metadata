import { copyFile, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { optimize } from "svgo";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const flagIconsRoot = dirname(createRequire(import.meta.url).resolve("flag-icons/package.json"));
const sourceFlags = join(flagIconsRoot, "flags");
const output = join(root, "generated");
const modulesOutput = join(output, "flags");
const svgOutput = join(output, "public", "flags");

const optimizeFlag = (svg, prefix) =>
  optimize(svg, {
    multipass: true,
    plugins: [
      "preset-default",
      "removeDimensions",
      "removeScripts",
      { name: "removeAttrs", params: { attrs: ["svg:id", "on.*"] } },
      { name: "prefixIds", params: { prefix, delim: "-" } },
    ],
  }).data;

const readCountryCodes = async () => {
  const countries = JSON.parse(await readFile(join(root, "countries_metadata.json"), "utf8"));
  return countries.map(({ code }) => code.toUpperCase());
};

const readRatios = async () => {
  const entries = await readdir(sourceFlags, { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
};

const assertFlagsExist = async (codes, ratios) => {
  const missing = [];
  for (const ratio of ratios) {
    const available = new Set(await readdir(join(sourceFlags, ratio)));
    for (const code of codes) {
      if (!available.has(`${code.toLowerCase()}.svg`)) missing.push(`${ratio}/${code}`);
    }
  }
  if (missing.length > 0) throw new Error(`flag-icons has no flag for: ${missing.join(", ")}`);
};

const writeFlag = async (code, ratio) => {
  const name = code.toLowerCase();
  const source = await readFile(join(sourceFlags, ratio, `${name}.svg`), "utf8");
  const svg = optimizeFlag(source, `flag-${name}-${ratio}`);
  await Promise.all([
    writeFile(join(modulesOutput, ratio, `${name}.ts`), `const flag: string = ${JSON.stringify(svg)};\n\nexport default flag;\n`),
    writeFile(join(svgOutput, ratio, `${name}.svg`), `${svg}\n`),
  ]);
};

const loaderModule = (codes, ratios) => {
  const loaders = codes.map((code) => {
    const name = code.toLowerCase();
    const byRatio = ratios.map((ratio) => `"${ratio}": () => import("./flags/${ratio}/${name}")`).join(", ");
    return `  ${code}: { ${byRatio} },`;
  });
  return [
    `export const flagRatios = ${JSON.stringify(ratios)} as const;`,
    "",
    "export type FlagRatio = (typeof flagRatios)[number];",
    "",
    `export type FlagCode = ${codes.map((code) => `"${code}"`).join(" | ")};`,
    "",
    "export const flagLoaders: Record<FlagCode, Record<FlagRatio, () => Promise<{ default: string }>>> = {",
    ...loaders,
    "};",
    "",
  ].join("\n");
};

const generate = async () => {
  const [codes, ratios] = await Promise.all([readCountryCodes(), readRatios()]);
  await assertFlagsExist(codes, ratios);

  await rm(output, { recursive: true, force: true });
  await Promise.all(
    ratios.flatMap((ratio) => [
      mkdir(join(modulesOutput, ratio), { recursive: true }),
      mkdir(join(svgOutput, ratio), { recursive: true }),
    ]),
  );

  await Promise.all(ratios.flatMap((ratio) => codes.map((code) => writeFlag(code, ratio))));
  await Promise.all([
    writeFile(join(output, "flag-loaders.ts"), loaderModule(codes, ratios)),
    copyFile(join(flagIconsRoot, "LICENSE"), join(svgOutput, "LICENSE")),
  ]);

  console.log(`Generated ${codes.length * ratios.length} flags for ${codes.length} countries (${ratios.join(", ")})`);
};

await generate();
