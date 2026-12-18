/**
 * Upload limits shared by the admin forms (checked before sending) and the
 * server actions (checked again on the server). Vercel refuses function
 * request bodies over 4.5 MB, so a file can be at most 4 MB: the rest is room
 * for the multipart overhead. next.config.ts sets serverActions.bodySizeLimit
 * to match; Next.js would otherwise refuse anything over 1 MB.
 */
export const UPLOAD_MAX_BYTES = 4 * 1024 * 1024;
export const UPLOAD_MAX_LABEL = "4 MB";

const NAMES: Record<string, string> = {
  "image/png": "PNG",
  "image/jpeg": "JPEG",
  "image/webp": "WebP",
  "image/avif": "AVIF",
  "image/gif": "GIF",
  "image/svg+xml": "SVG",
  "application/pdf": "PDF",
};

/** "PNG, JPEG or WebP" for an accept list such as "image/png,image/jpeg,image/webp". */
export function describeAccept(accept: string): string {
  const names = accept
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => NAMES[t] ?? t);
  return names.length > 1
    ? `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`
    : (names[0] ?? "");
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** Why a file can't be uploaded, or null when it can. Used on both sides. */
export function checkUpload(
  file: { name: string; size: number; type: string },
  accept: string,
): { title: string; description: string } | null {
  const allowed = accept.split(",").map((t) => t.trim());
  if (!allowed.includes(file.type))
    return {
      title: "File type not supported",
      description: `“${file.name}” is ${file.type ? (NAMES[file.type] ?? file.type) : "an unknown type"}. Use ${describeAccept(accept)}.`,
    };
  if (file.size > UPLOAD_MAX_BYTES)
    return {
      title: "File too large",
      description: `“${file.name}” is ${formatBytes(file.size)}. The limit is ${UPLOAD_MAX_LABEL}; compress or resize it and try again.`,
    };
  return null;
}

export const ACCEPT = {
  media: "image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml,application/pdf",
  image: "image/png,image/jpeg,image/webp,image/avif,image/gif",
  pdf: "application/pdf",
} as const;
