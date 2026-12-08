import { ref, watch } from 'vue'

/**
 * Remote list backing a drawer field, keyed off one reactive source.
 *
 * Replaces the hand-written `watch(src, () => api().then(set).catch(noop))`
 * shape the drawers repeat. Three things that pattern got wrong:
 *   - responses were unsequenced, so a slow earlier request could overwrite a
 *     newer one and leave the field showing options for the previous key;
 *   - there was no loading flag, so "still fetching" looked like "nothing found";
 *   - errors were discarded, so a failed fetch looked like an empty result.
 *
 * @param {import('vue').Ref|Function} source key to fetch for; falsy means
 *   "not applicable right now" and leaves the current data untouched, matching
 *   the guards the drawers already wrote (`if (isAssetModule && newVal)`).
 * @param {Function} fetcher receives the source value, returns a promise.
 * @param {object} [options]
 * @param {boolean} [options.immediate=true] fetch on setup, as the originals did.
 * @param {Function} [options.initial] factory for the empty value, used before the
 *   first response and after a failure. Defaults to a fresh []. A factory, not a
 *   value, so resets cannot hand every caller the same mutable object.
 * @param {Function} [options.onError] called with the error, for a notification.
 * @returns {{data: import('vue').Ref, loading: import('vue').Ref<boolean>, error: import('vue').Ref}}
 */
export function useSupportedData(source, fetcher, options = {}) {
  const { immediate = true, initial = () => [], onError } = options

  const data = ref(initial())
  const loading = ref(false)
  const error = ref(null)

  // Monotonic token: only the newest request may write. Guarantees last-call-wins
  // regardless of the order responses come back in.
  let latest = 0

  watch(
    source,
    (value) => {
      if (!value) return

      const request = ++latest
      loading.value = true
      error.value = null

      Promise.resolve(fetcher(value))
        .then((result) => {
          if (request !== latest) return
          data.value = result ?? initial()
        })
        .catch((e) => {
          if (request !== latest) return
          data.value = initial()
          error.value = e
          onError?.(e)
        })
        .finally(() => {
          if (request === latest) loading.value = false
        })
    },
    { immediate }
  )

  return { data, loading, error }
}
