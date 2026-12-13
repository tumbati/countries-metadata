const assert = require("node:assert/strict");
const { test } = require("node:test");
const { findCountryByCode, loadFlag } = require("@tumbati/countries-metadata");
const malawi = require("@tumbati/countries-metadata/flags/4x3/mw");

test("CommonJS consumers can load flags", async () => {
    assert.equal(findCountryByCode("MW").name, "Malawi");
    assert.equal(await loadFlag("MW"), malawi.default);
});
