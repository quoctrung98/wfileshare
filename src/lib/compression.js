// File types that are already compressed – skip gzip for these
const SKIP_PREFIXES = ['image/', 'video/', 'audio/']
const SKIP_EXACT = new Set([
  'application/zip',
  'application/x-zip-compressed',
  'application/gzip',
  'application/x-gzip',
  'application/x-rar-compressed',
  'application/vnd.rar',
  'application/x-7z-compressed',
  'application/x-bzip',
  'application/x-bzip2',
  'application/x-xz',
  'application/zstd',
])

/** Returns true if this MIME type is worth compressing */
export function shouldCompress(mimeType) {
  if (!mimeType) return false
  if (SKIP_PREFIXES.some(p => mimeType.startsWith(p))) return false
  if (SKIP_EXACT.has(mimeType)) return false
  return true
}

/** Compress a Blob using gzip. Returns a new Blob. */
export async function compressBlob(blob) {
  const stream = blob.stream().pipeThrough(new CompressionStream('gzip'))
  return new Response(stream).blob()
}

/**
 * Decompress a gzip-compressed Blob.
 * @param {Blob} blob - The compressed blob
 * @param {string} mimeType - Original MIME type to restore
 * @returns {Promise<Blob>}
 */
export async function decompressBlob(blob, mimeType) {
  const stream = blob.stream().pipeThrough(new DecompressionStream('gzip'))
  const decompressed = await new Response(stream).blob()
  return new Blob([decompressed], { type: mimeType || 'application/octet-stream' })
}
