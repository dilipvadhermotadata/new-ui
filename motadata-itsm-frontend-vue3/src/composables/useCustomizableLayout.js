import { ref, computed, watch } from 'vue'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'

/**
 * "Customize layout" section order for a detail-page sidebar, persisted per
 * module in the user preference (`moduleUserPreferences[].sections`, one
 * `{ view, order }` per section). Reusable across every new-detail-UI module.
 *
 * Every section carries the backend `view` key it is stored under. The server
 * validates that a save names exactly the module's section set, so the list a
 * panel passes here must match DetailViewSectionType for that model.
 *
 * Saved state is reconciled against the CURRENT `sections` list each time, so
 * a section added or removed after a user customised their layout degrades
 * gracefully instead of hiding new sections or leaving ghost entries.
 *
 * @param {string} moduleName backend model name, e.g. constants.REQUEST
 * @param {Array<{key: string, view: string, label: string}>} sections current
 *   section list (defines default order, labels and backend views)
 */
export function useCustomizableLayout(moduleName, sections) {
  const { detailSections } = usePreferenceComputed()
  const { updateModulePreference } = usePreferenceMethods()

  const byView = Object.fromEntries(sections.map((s) => [s.view, s]))
  const toItem = (s) => ({ key: s.key, label: s.label })

  function fromServer(saved) {
    const known = (saved || [])
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((s) => byView[s.view])
      .filter(Boolean)
    const missing = sections.filter((s) => !known.includes(s))
    return [...known, ...missing].map(toItem)
  }

  const saved = computed(() => detailSections.value(moduleName))
  const order = ref(fromServer(saved.value))

  let pendingSaves = 0
  watch(saved, (value) => {
    if (pendingSaves === 0) order.value = fromServer(value)
  })

  function orderIndex(key) {
    const idx = order.value.findIndex((s) => s.key === key)
    return idx === -1 ? sections.length : idx
  }

  const viewOf = (key) => sections.find((s) => s.key === key)?.view

  async function setOrder(items) {
    const previous = order.value
    order.value = items
    pendingSaves++
    try {
      await updateModulePreference({
        moduleName,
        sections: items.map((item, index) => ({ view: viewOf(item.key), order: index + 1 })),
      })
    } catch {
      order.value = previous
    } finally {
      pendingSaves--
      if (pendingSaves === 0 && saved.value?.length) order.value = fromServer(saved.value)
    }
  }

  function defaultOrder() {
    return sections.map(toItem)
  }

  function resetToDefault() {
    return setOrder(defaultOrder())
  }

  return { order, orderIndex, setOrder, defaultOrder, resetToDefault }
}
