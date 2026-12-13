import { flagLoaders, flagRatios, type FlagCode, type FlagRatio } from "../generated/flag-loaders";

export { flagRatios, type FlagCode, type FlagRatio };

export interface FlagOptions {
    ratio?: FlagRatio;
}

export const defaultFlagRatio: FlagRatio = "4x3";

export function isFlagRatio(value: unknown): value is FlagRatio {
    return flagRatios.some(ratio => ratio === value);
}

export function toFlagCode(code: string): FlagCode | undefined {
    const normalized = code.trim().toUpperCase();
    return Object.prototype.hasOwnProperty.call(flagLoaders, normalized) ? (normalized as FlagCode) : undefined;
}

export function hasFlag(code: string): boolean {
    return toFlagCode(code) !== undefined;
}

export async function loadFlag(code: string, { ratio = defaultFlagRatio }: FlagOptions = {}): Promise<string | undefined> {
    if (!isFlagRatio(ratio)) {
        throw new RangeError(`Unsupported flag ratio "${ratio}". Expected one of: ${flagRatios.join(", ")}`);
    }
    const flagCode = toFlagCode(code);
    if (!flagCode) {
        return undefined;
    }
    const flag = await flagLoaders[flagCode][ratio]();
    return flag.default;
}

export function toSvgDataUri(svg: string): string {
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export async function loadFlagDataUri(code: string, options?: FlagOptions): Promise<string | undefined> {
    const svg = await loadFlag(code, options);
    return svg === undefined ? undefined : toSvgDataUri(svg);
}
