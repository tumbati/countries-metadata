# countries-metadata

List of countries containing country code, currency, dial code, continent, capital, and flags.

## Purpose

The purpose of this repository is to provide a detailed list of country metadata, encompassing essential information for each country. The metadata includes:

- Country code: A unique code assigned to each country.
- Flag emoji: Emoji representation of the country's flag.
- SVG flag: A 4x3 and a 1x1 SVG flag for every country, loaded on demand.
- Country name: The name of the country.
- Dial code: The international dialing code for the country.
- Currency code: The code representing the country's currency.
- Continent: The continent to which the country belongs.
- Capital: The capital city of the country.

This data is stored in `countries_metadata.json` and can be utilized in various applications that require country-related information.

## Installation

npm:
```sh
npm install @tumbati/countries-metadata
```

pnpm:
```sh
pnpm add @tumbati/countries-metadata
```

yarn:
```sh
yarn add @tumbati/countries-metadata
```

## Usage

### Import the package

```ts
import { countries, type Country, findCountryByCode, getCountryByName, findCountriesByContinent, loadFlag, loadFlagDataUri } from "@tumbati/countries-metadata";
```

### Access all countries

An array containing metadata about various countries.

```ts
import { countries, type Country } from "@tumbati/countries-metadata";

console.log(countries); // Array of all countries
```

### Find a country by its code

```ts
import { findCountryByCode } from "@tumbati/countries-metadata";

const country = findCountryByCode('MW');
console.log(country); // { code: 'MW', name: 'Malawi', ... }
```

### Get a country by its name

```ts
import { getCountryByName } from "@tumbati/countries-metadata";

const country = getCountryByName('Malawi');
console.log(country); // { code: 'MW', name: 'Malawi', ... }
```

### Find countries in a specific continent

```ts
import { findCountriesByContinent } from "@tumbati/countries-metadata";

const africanCountries = findCountriesByContinent('Africa');
console.log(africanCountries); // Array of all African countries
```

### TypeScript Support

The package includes full TypeScript support with type definitions:

```ts
import { type Country } from "@tumbati/countries-metadata";

const myCountry: Country = {
    code: 'US',
    flag: '🇺🇸',
    name: 'United States',
    dial_code: '+1',
    currency_code: 'USD',
    continent: 'North America',
    capital: 'Washington, D.C.'
};
```

## SVG Flags

Every country has an SVG flag in two shapes: `4x3` (the default) and `1x1`. Flags are never part of the `countries` data, so importing the data costs nothing extra. Each flag is its own module, and bundlers download only the flags you actually show.

### `<country-flag>` element

A framework-agnostic custom element. Import it once, anywhere in your app:

```ts
import "@tumbati/countries-metadata/element";
```

```html
<country-flag code="MW"></country-flag>
<country-flag code="MW" ratio="1x1"></country-flag>
<country-flag code="MW" label="Flag of Malawi"></country-flag>
<country-flag code="MW" decorative></country-flag>
```

| Attribute / property | Description |
|---|---|
| `code` | Country code, case-insensitive. |
| `ratio` | `4x3` (default) or `1x1`. |
| `label` | Alternative text. Defaults to the country name. |
| `decorative` | Hides the flag from assistive technology, for flags next to a visible country name. |

The flag is `1em` tall, so it follows the surrounding font size. Resize it with `height` (or `block-size`) and style the image with `::part(image)`:

```css
country-flag {
    height: 1.5rem;
    border-radius: 2px;
}

country-flag::part(image) {
    object-fit: contain;
}
```

The element dispatches `load` when the flag is shown and `error` when the code has no flag.

#### React

React 19 supports custom elements natively:

```tsx
import "@tumbati/countries-metadata/element";

export function CountryOption({ code, name }: { code: string; name: string }) {
    return (
        <span>
            <country-flag code={code} decorative /> {name}
        </span>
    );
}
```

For TypeScript, declare the element once:

```ts
import type { CountryFlagElement } from "@tumbati/countries-metadata/element";
import type { DetailedHTMLProps, HTMLAttributes } from "react";

declare module "react" {
    namespace JSX {
        interface IntrinsicElements {
            "country-flag": DetailedHTMLProps<HTMLAttributes<CountryFlagElement>, CountryFlagElement> & {
                code: string;
                ratio?: "4x3" | "1x1";
                label?: string;
                decorative?: boolean;
            };
        }
    }
}
```

#### Vue

Tell the Vue compiler that `country-flag` is a custom element:

```ts
// vite.config.ts
vue({
    template: {
        compilerOptions: {
            isCustomElement: tag => tag === "country-flag",
        },
    },
});
```

```vue
<script setup lang="ts">
import "@tumbati/countries-metadata/element";
</script>

<template>
    <country-flag :code="country.code" ratio="1x1" />
</template>
```

#### Angular

Add `CUSTOM_ELEMENTS_SCHEMA` to the component that uses it:

```ts
import { Component, CUSTOM_ELEMENTS_SCHEMA, input } from "@angular/core";
import "@tumbati/countries-metadata/element";

@Component({
    selector: "app-country-option",
    template: `<country-flag [attr.code]="code()" decorative></country-flag> {{ name() }}`,
    schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class CountryOptionComponent {
    code = input.required<string>();
    name = input.required<string>();
}
```

#### Server-side rendering

Importing the element on the server is safe, and it renders once the page runs in the browser. If the flag has to be in the server-rendered HTML, render an `<img>` with a data URI instead:

```tsx
const src = await loadFlagDataUri("MW");

<img src={src} alt="Malawi" width={20} height={15} />
```

### Loading flags in code

```ts
import { hasFlag, loadFlag, loadFlagDataUri } from "@tumbati/countries-metadata";

hasFlag("mw"); // true

const svg = await loadFlag("MW"); // '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">...</svg>'
const square = await loadFlag("MW", { ratio: "1x1" });
const src = await loadFlagDataUri("MW"); // 'data:image/svg+xml,...', ready for <img src>

await loadFlag("ZZ"); // undefined
```

Prefer `loadFlagDataUri` with an `<img>`. If you insert the SVG markup into the page yourself, use the string from this package as is. Never build it from user input.

### Importing a single flag

```ts
import malawi from "@tumbati/countries-metadata/flags/4x3/mw";
import malawiSquare from "@tumbati/countries-metadata/flags/1x1/mw";
```

### Raw SVG files

The SVG files are published too, for bundler asset imports or a CDN:

```ts
import malawiUrl from "@tumbati/countries-metadata/flags/4x3/mw.svg?url";
```

```html
<img src="https://cdn.jsdelivr.net/npm/@tumbati/countries-metadata/dist/flags/4x3/mw.svg" alt="Malawi" width="20" height="15">
```

## Data Sources

The country data, including continent and capital information, was sourced from [this Gist by tiagodealmeida](https://gist.github.com/tiagodealmeida/0b97ccf117252d742dddf098bc6cc58a). The original data was enriched by integrating additional details like dial codes and currency codes.

The flag emojis used in the metadata were sourced from the [country-flag-emoji-json](https://github.com/risan/country-flag-emoji-json) repository by [Risan](https://github.com/risan).

The SVG flags come from [flag-icons](https://github.com/lipis/flag-icons) by [Panayiotis Lipiridis](https://github.com/lipis), licensed under the MIT License. Its license ships with the package at `@tumbati/countries-metadata/flags/LICENSE`.

## How the Data was Generated

The `countries_metadata.json` file was generated by processing data from the [country-flag-emoji-json](https://github.com/risan/country-flag-emoji-json) repository and augmenting it with information sourced from [tiagodealmeida's Gist](https://gist.github.com/tiagodealmeida/0b97ccf117252d742dddf098bc6cc58a). This resulted in a comprehensive dataset containing various details for each country.

## Generating the Flags

The SVG flags are generated at build time from the pinned `flag-icons` dev dependency. `npm run build` optimizes every flag for the countries in `countries_metadata.json` and fails if any country has no flag. To update the flags, bump `flag-icons` and rebuild.

```sh
npm run build
npm test
```

## Contributing

If you have additional information or updates to the country metadata, feel free to contribute to this repository by submitting a pull request.

## License

This repository is licensed under the [MIT License](LICENSE).
