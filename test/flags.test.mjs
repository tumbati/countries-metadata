import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { test } from "node:test";
import {
    countries,
    defaultFlagRatio,
    flagRatios,
    hasFlag,
    loadFlag,
    loadFlagDataUri,
    toFlagCode,
} from "@tumbati/countries-metadata";
import malawi from "@tumbati/countries-metadata/flags/4x3/mw";

const require = createRequire(import.meta.url);

test("every country has a flag in every ratio", async () => {
    for (const { code } of countries) {
        for (const ratio of flagRatios) {
            const svg = await loadFlag(code, { ratio });
            assert.match(svg, /^<svg[^>]+viewBox="0 0 \d+ \d+"/, `${ratio}/${code}`);
        }
    }
});

test("flags contain no scripts, event handlers or external references", async () => {
    for (const { code } of countries) {
        for (const ratio of flagRatios) {
            const svg = await loadFlag(code, { ratio });
            assert.doesNotMatch(svg, /<script|\son[a-z]+=|href="(?!#)/i, `${ratio}/${code}`);
        }
    }
});

test("flag ids are unique to each flag", async () => {
    const owners = new Map();
    for (const { code } of countries) {
        for (const ratio of flagRatios) {
            const svg = await loadFlag(code, { ratio });
            for (const [, id] of svg.matchAll(/\sid="([^"]+)"/g)) {
                const owner = `${ratio}/${code}`;
                assert.ok(!owners.has(id) || owners.get(id) === owner, `${id} used by ${owners.get(id)} and ${owner}`);
                owners.set(id, owner);
            }
        }
    }
});

test("codes are matched case-insensitively", async () => {
    assert.equal(toFlagCode(" mw "), "MW");
    assert.equal(hasFlag("mw"), true);
    assert.equal(await loadFlag("mw"), await loadFlag("MW"));
});

test("unknown codes resolve to undefined", async () => {
    assert.equal(hasFlag("ZZ"), false);
    assert.equal(hasFlag("toString"), false);
    assert.equal(await loadFlag("ZZ"), undefined);
    assert.equal(await loadFlagDataUri("ZZ"), undefined);
});

test("unsupported ratios are rejected", async () => {
    await assert.rejects(loadFlag("MW", { ratio: "16x9" }), RangeError);
});

test("the default ratio is 4x3", async () => {
    assert.equal(defaultFlagRatio, "4x3");
    assert.equal(await loadFlag("MW"), malawi);
});

test("data URIs decode back to the flag", async () => {
    const uri = await loadFlagDataUri("MW", { ratio: "1x1" });
    assert.ok(uri.startsWith("data:image/svg+xml,"));
    assert.equal(decodeURIComponent(uri.slice("data:image/svg+xml,".length)), await loadFlag("MW", { ratio: "1x1" }));
});

test("raw SVG files and the flag-icons license are exported", async () => {
    const svg = await readFile(require.resolve("@tumbati/countries-metadata/flags/1x1/mw.svg"), "utf8");
    assert.equal(svg.trim(), await loadFlag("MW", { ratio: "1x1" }));
    const license = await readFile(require.resolve("@tumbati/countries-metadata/flags/LICENSE"), "utf8");
    assert.match(license, /MIT/);
});

test("the emoji flag is still part of the country data", () => {
    assert.equal(countries.find(({ code }) => code === "MW").flag, "🇲🇼");
});
