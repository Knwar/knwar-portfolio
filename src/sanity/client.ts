import { createClient } from '@sanity/client';
import imageUrlBuilder from '@sanity/image-url';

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

const builder = imageUrlBuilder(client);

export function urlFor(source: any) {
    return builder.image(source);
}
