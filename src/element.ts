import { findCountryByCode } from "./countries";
import { defaultFlagRatio, isFlagRatio, loadFlagDataUri, toFlagCode, type FlagRatio } from "./flags";

export const countryFlagTagName = "country-flag";

const styles = `
:host {
    display: inline-block;
    block-size: 1em;
    aspect-ratio: 4 / 3;
    vertical-align: -0.125em;
    overflow: hidden;
    contain: content;
}
:host([ratio="1x1"]) {
    aspect-ratio: 1;
}
:host([hidden]) {
    display: none;
}
img {
    display: block;
    inline-size: 100%;
    block-size: 100%;
    object-fit: cover;
}
img[hidden] {
    display: none;
}
`;

const reflectedProperties = ["code", "ratio", "label", "decorative"] as const;

const ElementBase: typeof HTMLElement =
    typeof HTMLElement === "undefined" ? (class {} as typeof HTMLElement) : HTMLElement;

export class CountryFlagElement extends ElementBase {
    static readonly observedAttributes = [...reflectedProperties];

    readonly #image: HTMLImageElement;
    #renderedFlag = "";
    #request = 0;

    constructor() {
        super();
        const root = this.shadowRoot ?? this.attachShadow({ mode: "open" });
        const style = document.createElement("style");
        style.textContent = styles;
        this.#image = document.createElement("img");
        this.#image.setAttribute("part", "image");
        this.#image.decoding = "async";
        this.#image.draggable = false;
        this.#image.hidden = true;
        this.#image.addEventListener("load", () => this.dispatchEvent(new Event("load")));
        this.#image.addEventListener("error", () => this.dispatchEvent(new Event("error")));
        root.replaceChildren(style, this.#image);
    }

    get code(): string {
        return this.getAttribute("code") ?? "";
    }

    set code(value: string) {
        this.setAttribute("code", value);
    }

    get ratio(): FlagRatio {
        const ratio = this.getAttribute("ratio");
        return isFlagRatio(ratio) ? ratio : defaultFlagRatio;
    }

    set ratio(value: FlagRatio) {
        this.setAttribute("ratio", value);
    }

    get label(): string | null {
        return this.getAttribute("label");
    }

    set label(value: string | null) {
        if (value === null) {
            this.removeAttribute("label");
        } else {
            this.setAttribute("label", value);
        }
    }

    get decorative(): boolean {
        return this.hasAttribute("decorative");
    }

    set decorative(value: boolean) {
        this.toggleAttribute("decorative", value);
    }

    connectedCallback(): void {
        reflectedProperties.forEach(property => this.#upgradeProperty(property));
        this.#render();
    }

    attributeChangedCallback(_name: string, previous: string | null, next: string | null): void {
        if (previous !== next && this.isConnected) {
            this.#render();
        }
    }

    #upgradeProperty(property: (typeof reflectedProperties)[number]): void {
        if (Object.prototype.hasOwnProperty.call(this, property)) {
            const value = (this as Record<string, unknown>)[property];
            delete (this as Record<string, unknown>)[property];
            (this as Record<string, unknown>)[property] = value;
        }
    }

    #render(): void {
        const flagCode = toFlagCode(this.code);
        this.#image.alt = this.#alternativeText(flagCode);

        const flag = flagCode ? `${flagCode}/${this.ratio}` : "";
        if (flag !== this.#renderedFlag) {
            this.#renderedFlag = flag;
            void this.#loadFlag(flagCode);
        }
    }

    #alternativeText(flagCode: string | undefined): string {
        if (this.decorative) {
            return "";
        }
        return this.label ?? (flagCode ? findCountryByCode(flagCode)?.name : undefined) ?? "";
    }

    async #loadFlag(flagCode: string | undefined): Promise<void> {
        const request = ++this.#request;
        const source = flagCode ? await loadFlagDataUri(flagCode, { ratio: this.ratio }).catch(() => undefined) : undefined;
        if (request !== this.#request) {
            return;
        }
        if (source === undefined) {
            this.#image.hidden = true;
            this.#image.removeAttribute("src");
            if (this.code) {
                this.dispatchEvent(new Event("error"));
            }
            return;
        }
        this.#image.src = source;
        this.#image.hidden = false;
    }
}

declare global {
    interface HTMLElementTagNameMap {
        [countryFlagTagName]: CountryFlagElement;
    }
}

if (typeof customElements !== "undefined" && !customElements.get(countryFlagTagName)) {
    customElements.define(countryFlagTagName, CountryFlagElement);
}
