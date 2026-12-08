import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { isMissingCustomField } from '@utils/archived-selection'
import { resolveFieldName } from './resolve-field-name'

/**
 * State of a condition row whose custom field was deleted after it was saved.
 * The row keeps its stored id so it stays auditable.
 * All arguments are getters. `module`, `fieldId` and `parentId` are what the name is looked up by;
 * if it isn't found, the label shows the id. `placeholder` is undefined unless archived.
 */
export function useArchivedField({ condition, options, fieldId, module, parentId, disabled }) {
  const { t, tc } = useI18n()

  const isArchivedField = computed(() => isMissingCustomField(condition(), options()))
  const lookupId = computed(fieldId)
  const resolvedFieldName = ref(undefined)

  watch(
    [isArchivedField, lookupId],
    ([archived, id]) => {
      resolvedFieldName.value = undefined
      const moduleName = module()
      if (!archived || isNaN(id) || !moduleName) return
      resolveFieldName(moduleName, id, parentId()).then((name) => {
        // ignore a late response after the row switched to another field
        if (lookupId.value === id) resolvedFieldName.value = name
      })
    },
    { immediate: true }
  )

  // archived_field_label ("{name} (Archived)") is served by the backend locale API.
  const archivedFieldLabel = computed(() =>
    t('archived_field_label', {
      name: resolvedFieldName.value || `${tc('custom_field')} ${lookupId.value}`,
    })
  )

  // Blocks saving until the archived condition is removed or changed.
  // A disabled row can't be fixed, so it must not block.
  const qualificationRules = computed(() =>
    isArchivedField.value && !disabled() ? 'required|archived_field' : 'required'
  )

  const archivedPlaceholder = computed(() =>
    isArchivedField.value ? archivedFieldLabel.value : undefined
  )

  return { isArchivedField, archivedFieldLabel, qualificationRules, archivedPlaceholder }
}
