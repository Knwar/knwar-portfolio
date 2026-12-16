import { createClient } from '@sanity/client';
import { createImageUrlBuilder } from '@sanity/image-url';

// SANITY_API_HOST is only read by Node (the build); it lets the build be
// tested against a stand-in server. It is never set in the browser.
const apiHostOverride =
    typeof process !== 'undefined' ? process.env?.SANITY_API_HOST : undefined;

export const client = createClient({
    projectId: "67a7lkqn",
    dataset: "production",
    apiVersion: "2024-01-01",
    useCdn: false,
    ...(apiHostOverride ? { apiHost: apiHostOverride, useProjectHostname: false } : {}),
});

const builder = createImageUrlBuilder(client);

export function urlFor(source: any) {
    return builder.image(source);
}

const ASSET_ID_DIMS = /^image-[a-f0-9]+-(\d+)x(\d+)-[a-z0-9]+$/;

/**
 * Pixel size of a Sanity image, read from its asset id
 * (`image-<hash>-<width>x<height>-<ext>`), so no query change is needed.
 * When the image has a crop, the cropped size is returned. Hotspot does not
 * change the size and is ignored. Returns null when the id has no size.
 */
export function imageDims(source: any): { width: number; height: number } | null {
    const id: unknown = source?.asset?._ref ?? source?.asset?._id;
    if (typeof id !== 'string') return null;
    const match = ASSET_ID_DIMS.exec(id);
    if (!match) return null;
    let width = Number(match[1]);
    let height = Number(match[2]);
    const crop = source?.crop;
    if (crop) {
        width = Math.round(width * (1 - (crop.left ?? 0) - (crop.right ?? 0)));
        height = Math.round(height * (1 - (crop.top ?? 0) - (crop.bottom ?? 0)));
    }
    return { width, height };
}

/**
 * Loading attributes for an <img>: the page's first image gets
 * fetchpriority="high" and no `loading`; every other image is lazy.
 * Written lowercase because React 18 does not know `fetchPriority` and would
 * otherwise warn; the lowercase attribute is passed through as-is.
 */
export function imgLoading(priority: boolean): Record<string, string> {
    return priority ? { fetchpriority: 'high' } : { loading: 'lazy' };
}

export interface SanityImgAttrs {
    src: string;
    srcSet?: string;
    width?: number;
    height?: number;
}

/**
 * Responsive attributes for a Sanity image: `src`, `srcSet`, `width`, `height`.
 * - `widths`: candidate widths, ascending. `src` is the middle one.
 * - `ratio`: width / height for fixed-crop slots (the URL crops to it);
 *   otherwise the aspect comes from the asset id.
 * - `quality`: defaults to 80.
 * Widths larger than the source are dropped (the smallest is always kept).
 * With no known size and no ratio, only `src` (the largest width) is returned
 * and the container's CSS aspect-ratio keeps the layout stable.
 */
export function sanityImg(
    source: any,
    { widths, ratio, quality = 80 }: { widths: number[]; ratio?: number; quality?: number },
): SanityImgAttrs {
    const dims = imageDims(source);
    const url = (w: number) => {
        let b = urlFor(source).width(w);
        if (ratio) b = b.height(Math.round(w / ratio));
        return b.auto('format').quality(quality).url();
    };

    if (!dims && !ratio) {
        return { src: url(widths[widths.length - 1]) };
    }

    const kept = dims ? widths.filter((w) => w <= dims.width) : widths.slice();
    if (kept.length === 0) kept.push(widths[0]);

    const middle = widths[Math.floor((widths.length - 1) / 2)];
    const srcWidth = Math.min(middle, kept[kept.length - 1]);
    const height = ratio
        ? Math.round(srcWidth / ratio)
        : Math.round((srcWidth * dims!.height) / dims!.width);

    return {
        src: url(srcWidth),
        srcSet: kept.map((w) => `${url(w)} ${w}w`).join(', '),
        width: srcWidth,
        height,
    };
}
