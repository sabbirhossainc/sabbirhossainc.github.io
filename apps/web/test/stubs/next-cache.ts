// Loaders mark themselves with "use cache" and tag entries; without a Next.js
// build those are no-ops, so every call reads the seeded database directly.
export const cacheLife = () => {};
export const cacheTag = () => {};
export const revalidateTag = () => {};
export const updateTag = () => {};
