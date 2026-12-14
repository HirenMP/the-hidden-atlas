// Blob converts lone surrogates to U+FFFD. For damaged strings, serialize
// the original JS string as a JSON value. JSON.parse recovers every code unit.
export function exportSave(raw: string) {
  const damaged = /[\uD800-\uDFFF]/u.test(raw)
  return {
    text: damaged ? JSON.stringify(raw) : raw,
    suffix: damaged ? '.utf16-string.json' : '.json',
    damaged,
  }
}
