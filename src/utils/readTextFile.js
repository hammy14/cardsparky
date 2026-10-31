// Robustly read a CSV/TSV File into text.
//
// Excel and many spreadsheet tools export CSVs as Windows-1252 (a Latin-1
// superset), not UTF-8. Reading such a file with the default UTF-8 decoder
// corrupts accented characters (é, ñ, ü, “smart quotes”, em–dashes, €) into
// the Unicode replacement character U+FFFD ("�"). That replacement char then
// cannot be stored in the latin1 set columns and aborts the whole import.
//
// Strategy: decode as UTF-8 first. If the result is clean (no replacement
// char) or the file declares a UTF-8 BOM, use it. Otherwise fall back to
// Windows-1252, which both preserves the original characters and maps cleanly
// onto MySQL's latin1 columns.
export async function readTextFileSmart(file) {
  const bytes = new Uint8Array(await file.arrayBuffer())

  // Honor a UTF-8 BOM if present (strip it so it doesn't pollute the header).
  const hasBom = bytes.length >= 3 && bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF
  if (hasBom) {
    return new TextDecoder('utf-8').decode(bytes.subarray(3))
  }

  const utf8 = new TextDecoder('utf-8').decode(bytes)
  if (!utf8.includes('\uFFFD')) return utf8

  // Replacement chars appeared → this is almost certainly a legacy
  // Windows-1252 / Latin-1 export. Re-decode with that encoding.
  try {
    return new TextDecoder('windows-1252').decode(bytes)
  } catch {
    return utf8
  }
}
