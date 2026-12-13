import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { JSDOM } from "jsdom";

const { window } = new JSDOM("<!DOCTYPE html><html><body></body></html>");
for (const name of ["window", "document", "HTMLElement", "customElements", "Event"]) {
    globalThis[name] = window[name];
}

const pending = document.createElement("country-flag");
pending.code = "KE";
document.body.append(pending);

const { CountryFlagElement, countryFlagTagName } = await import("@tumbati/countries-metadata/element");
const { loadFlagDataUri } = await import("@tumbati/countries-metadata");

const imageOf = element => element.shadowRoot.querySelector("img");

const waitFor = async condition => {
    for (let attempt = 0; attempt < 100; attempt += 1) {
        if (condition()) {
            return;
        }
        await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.fail("condition was not met in time");
};

const mount = attributes => {
    const element = document.createElement(countryFlagTagName);
    for (const [name, value] of Object.entries(attributes)) {
        element.setAttribute(name, value);
    }
    document.body.append(element);
    return element;
};

beforeEach(() => {
    document.body.replaceChildren();
});

test("registers the country-flag element", () => {
    assert.equal(customElements.get("country-flag"), CountryFlagElement);
});

test("upgrades properties set before the element was defined", async () => {
    await waitFor(() => imageOf(pending).hasAttribute("src"));
    assert.equal(imageOf(pending).src, await loadFlagDataUri("KE"));
    assert.equal(pending.getAttribute("code"), "KE");
});

test("renders the flag with the country name as alternative text", async () => {
    const element = mount({ code: "mw" });
    await waitFor(() => !imageOf(element).hidden);
    assert.equal(imageOf(element).src, await loadFlagDataUri("MW"));
    assert.equal(imageOf(element).alt, "Malawi");
    assert.equal(imageOf(element).getAttribute("part"), "image");
});

test("uses the label when given and no text when decorative", () => {
    const element = mount({ code: "MW", label: "Flag of Malawi" });
    assert.equal(imageOf(element).alt, "Flag of Malawi");
    element.decorative = true;
    assert.equal(imageOf(element).alt, "");
});

test("switches ratio", async () => {
    const element = mount({ code: "MW" });
    element.ratio = "1x1";
    const square = await loadFlagDataUri("MW", { ratio: "1x1" });
    await waitFor(() => imageOf(element).src === square);
});

test("keeps only the latest flag when the code changes quickly", async () => {
    const element = mount({ code: "MW" });
    element.code = "ZM";
    element.code = "TZ";
    const tanzania = await loadFlagDataUri("TZ");
    await waitFor(() => imageOf(element).src === tanzania);
    await new Promise(resolve => setTimeout(resolve, 50));
    assert.equal(imageOf(element).src, tanzania);
    assert.equal(imageOf(element).alt, "Tanzania, United Republic of Tanzania");
});

test("hides the image and reports an error for unknown codes", async () => {
    const element = mount({ code: "MW" });
    await waitFor(() => !imageOf(element).hidden);
    const failed = new Promise(resolve => element.addEventListener("error", resolve, { once: true }));
    element.code = "ZZ";
    await failed;
    assert.equal(imageOf(element).hidden, true);
    assert.equal(imageOf(element).hasAttribute("src"), false);
});
