import { computed, unref, ref, onBeforeUnmount } from 'vue'
import Bus from '@utils/emitter'

// Vue 2 mixin (field-rule.js) migrated to a composable
// Usage: const { isHide } = useFieldRule(field, applyFormRules, fieldRulesState)
export function useFieldRule(field, applyFormRules, fieldRulesState) {
  const hiddenOverride = ref(null)

  // Set up event listener for form:helper:set:hide
  const hideHandler = ({ field: fieldName, value }) => {
    const f = unref(field) || {}
    if (fieldName === (f.title || '').toLowerCase()) {
      hiddenOverride.value = value
    }
  }
  Bus.on('form:helper:set:hide', hideHandler)

  onBeforeUnmount(() => {
    Bus.off('form:helper:set:hide', hideHandler)
  })

  const isHide = computed(() => {
    const f = unref(field) || {}
    const apply = !!unref(applyFormRules)
    const frs = unref(fieldRulesState) || {}

    if (f.markAsHidden) {
      return true
    }

    if (hiddenOverride.value !== null) {
      return hiddenOverride.value
    }

    if (!apply) {
      return false
    }

    const fieldKey = f.isSystemField ? f.paramName : f.id
    const state = frs[fieldKey] || {}
    return !!state.hide
  })

  return { isHide }
}
