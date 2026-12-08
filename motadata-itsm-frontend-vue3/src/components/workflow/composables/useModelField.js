import { computed } from 'vue'

/**
 * Two-way proxy for one key of an object `modelValue`, the shape every node drawer
 * uses to edit part of its node's configuration.
 *
 * @param {object} props component props (must carry `modelValue`)
 * @param {Function} emit component emit
 * @param {string} key the field to read and write
 * @param {object} [options]
 * @param {*} [options.fallback] returned when the stored value is nullish or ''
 * @param {object} [options.extra] keys merged in alongside on every write,
 *   e.g. `{ actionType: 'createRecordAction' }`
 */
export function useModelField(props, emit, key, options = {}) {
  const { fallback, extra } = options
  const hasFallback = 'fallback' in options

  return computed({
    get() {
      const value = (props.modelValue || {})[key]
      if (hasFallback && (value === undefined || value === null || value === '')) {
        return fallback
      }
      return value
    },
    set: (value) =>
      emit('update:modelValue', { ...(props.modelValue || {}), [key]: value, ...extra }),
  })
}

/**
 * Same proxy for several keys at once. An entry is either a key name or a
 * `[key, options]` pair.
 *
 * @param {object} props
 * @param {Function} emit
 * @param {(string|[string, object])[]} keys
 * @returns {Record<string, import('vue').WritableComputedRef<any>>}
 */
export function useModelFields(props, emit, keys) {
  return keys.reduce((acc, entry) => {
    const [key, options] = Array.isArray(entry) ? entry : [entry, undefined]
    acc[key] = useModelField(props, emit, key, options)
    return acc
  }, {})
}
