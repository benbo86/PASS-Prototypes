// Lets a page hand Dev Edit extra things to save alongside its own edits —
// e.g. a table's dragged column widths. Dev Edit counts them as unsaved
// edits, "Save as version" saves them too, and "Close" discards them.
//
// registerDevEditExtra(id, { getCount, save, discard }):
//   getCount() -> number of unsaved changes (0 when clean)
//   save()     -> Promise<boolean>, true once saved (Dev Edit is signed in by then)
//   discard()  -> put it back to the last saved state
// Call notifyDevEditExtras() whenever getCount() could have changed.
const extras = new Map()
const listeners = new Set()

export function registerDevEditExtra(id, extra) {
  extras.set(id, extra)
  notifyDevEditExtras()
  return () => { extras.delete(id); notifyDevEditExtras() }
}
export function notifyDevEditExtras() { listeners.forEach(l => l()) }
export function subscribeDevEditExtras(cb) { listeners.add(cb); return () => listeners.delete(cb) }
export function devEditExtrasCount() {
  let n = 0
  extras.forEach(x => { n += x.getCount() })
  return n
}
export async function saveDevEditExtras() {
  const results = []
  for (const x of extras.values()) if (x.getCount() > 0) results.push(await x.save())
  return results.every(Boolean)
}
export function discardDevEditExtras() { extras.forEach(x => x.getCount() > 0 && x.discard()) }
