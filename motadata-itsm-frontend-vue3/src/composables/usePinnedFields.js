import { ref, computed, watch } from 'vue'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { CUSTOM_FIELD_PIN_PREFIX } from './useCustomFieldPin'

const NUMERIC_ID = /^\d+$/

// Server stores pinnedFields as strings: system field key, or custom field id ("1234").
// Older rows may still hold the id as a number, so both read back as `custom:<id>`.
export function toPinKey(serverValue) {
  const value = String(serverValue)
  return NUMERIC_ID.test(value) ? `${CUSTOM_FIELD_PIN_PREFIX}${value}` : value
}

export function toServerPin(key) {
  if (!key.startsWith(CUSTOM_FIELD_PIN_PREFIX)) return key
  const id = key.slice(CUSTOM_FIELD_PIN_PREFIX.length)
  return NUMERIC_ID.test(id) ? id : key
}

function fromServer(saved) {
  return Array.isArray(saved) ? saved.map(toPinKey) : []
}

/**
 * "Pin this field to the top" state for a detail-page sidebar, persisted per
 * module in the user preference (`moduleUserPreferences[].pinnedFields`).
 * Reusable across every module that ships the new detail UI. Each toggle goes
 * through the standard preference save, so the user gets its success toast.
 *
 * Nothing is pinned until the user pins something; the server list is the only source.
 *
 * @param {string} moduleName backend model name, e.g. constants.REQUEST
 */
export function usePinnedFields(moduleName) {
  const { pinnedFields } = usePreferenceComputed()
  const { updateModulePreference } = usePreferenceMethods()

  const saved = computed(() => pinnedFields.value(moduleName))
  const pinned = ref(fromServer(saved.value))
  const pinnedCustomFieldKeys = computed(() =>
    pinned.value.filter((key) => key.startsWith(CUSTOM_FIELD_PIN_PREFIX))
  )

  // Rapid toggles overlap in flight; syncing from the server mid-flight would
  // briefly undo the newer toggle, so only the last save's response is applied.
  let pendingSaves = 0
  watch(saved, (value) => {
    if (pendingSaves === 0) pinned.value = fromServer(value)
  })

  function isPinned(key) {
    return pinned.value.includes(key)
  }

  async function togglePin(key) {
    const previous = pinned.value
    pinned.value = isPinned(key) ? previous.filter((k) => k !== key) : [...previous, key]
    pendingSaves++
    try {
      await updateModulePreference({ moduleName, pinnedFields: pinned.value.map(toServerPin) })
    } catch {
      pinned.value = previous
    } finally {
      pendingSaves--
      // Settle on what the last response returned; a response without the
      // field (nothing saved server-side yet) leaves the local state alone.
      if (pendingSaves === 0 && Array.isArray(saved.value)) {
        pinned.value = fromServer(saved.value)
      }
    }
  }

  return { pinned, pinnedCustomFieldKeys, isPinned, togglePin }
}
