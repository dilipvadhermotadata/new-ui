// Cache the in-flight/completed promise per key so concurrent or repeat
// calls with the same key share one request instead of firing duplicates.
export function memoizeAsync(fn) {
  const cache = new Map()
  const memoized = (key, ...args) => {
    if (!cache.has(key)) {
      cache.set(
        key,
        fn(...args).catch((error) => {
          cache.delete(key) // allow retry on failure
          throw error
        })
      )
    }
    return cache.get(key)
  }
  memoized.clear = () => cache.clear()
  return memoized
}
