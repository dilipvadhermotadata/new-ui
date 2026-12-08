<template>
  <FlotoConfirmModal
    :open="showModal"
    prevent-auto-close-on-confirm
    :processing="processing"
    @hide="handleHide"
    @cancel="handleHide"
    @confirm="handleConfirmAction"
  >
    <template v-slot:icon>
      <MIcon name="info-circle" class="w-full text-primary" size="2x" />
    </template>
    <template v-slot:message>
      {{
        t('confirm_update', {
          resource: '',
        })
      }}
    </template>
  </FlotoConfirmModal>
</template>

<script setup>
import { ref, computed, defineExpose } from 'vue'
import Intersection from 'lodash/intersection'
import CloneDeep from 'lodash/cloneDeep'
import IsEqual from 'lodash/isEqual'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import { useStatusComputed } from '@/state/status/helpers'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'

defineOptions({
  name: 'DialogRulesConfirmModal',
})

const props = defineProps({
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['confirm'])

// Composables
const { t } = useI18n()

// State
const showModal = ref(false)
const processing = ref(false)

// Custom rules and status computed properties
const { getDialogFields, getQualifiedDialogFields } = useCustomRulesComputed()
const {
  requestStatus,
  problemStatus,
  changeStatus,
  releaseStatus,
  taskStatus,
  assetStatus,
  purchaseStatus,
} = useStatusComputed()

// Create computed properties for dialog fields and qualified dialog fields
const dialogFields = computed(() => {
  return getDialogFields(props.moduleName)
})

const qualifiedDialogFields = computed(() => {
  return getQualifiedDialogFields(props.moduleName)
})

// Create computed properties for status based on module name
const moduleStatus = computed(() => {
  const module =
    props.moduleName === constants.SERVICE_CATALOG ? constants.REQUEST : props.moduleName

  switch (module) {
    case constants.REQUEST:
      return requestStatus.value
    case constants.PROBLEM:
      return problemStatus.value
    case constants.CHANGE:
      return changeStatus.value
    case constants.RELEASE:
      return releaseStatus.value
    case constants.TASK:
      return taskStatus.value
    case constants.ASSET:
      return assetStatus.value
    case constants.PURCHASE:
      return purchaseStatus.value
    default:
      return []
  }
})

// Methods
const handleConfirmAction = () => {
  processing.value = true
  emit('confirm')
}

const handleHide = () => {
  showModal.value = false
  processing.value = false
}

const handleShow = () => {
  showModal.value = true
  processing.value = false
}

const isFieldValueChanged = (field, change, resource) =>
  Array.isArray(change[field])
    ? !IsEqual(change[field], resource[field])
    : change[field] !== resource[field]

const handleCheckUpdatedFieldAvailableInDialogField = (fields, change, resource) => {
  let isUpdated = false
  fields.forEach((field) => {
    if (field in change && isFieldValueChanged(field, change, resource)) {
      isUpdated = true
      return isUpdated
    }
  })
  return isUpdated
}

const isQualifiedFieldAvailable = (fields, qualifiedFields) => {
  // Filter out archived fields
  const filteredValues = fields.filter((field) => !field.archived).map((i) => i.key)

  // Check if there are any qualified fields available
  return Intersection(filteredValues, qualifiedFields).length > 0
}

const checkIsDialogRulesQualifide = (change, fields, qualifiedFields, resource) => {
  const module =
    props.moduleName === constants.SERVICE_CATALOG ? constants.REQUEST : props.moduleName

  const vueXKeys = {
    statusId: `${module}Status`,
  }

  const dialogFieldsToUse = fields || CloneDeep(dialogFields.value || [])
  let qualifiedDialogFieldsToUse = CloneDeep(qualifiedDialogFields.value || {})

  if (fields && qualifiedFields) {
    qualifiedDialogFieldsToUse = qualifiedFields
  }

  // Convert dialog fields to strings
  const dialogFieldKeys = dialogFieldsToUse.map(String)

  // Find fields that have changes. Without a baseline resource (bulk update) the
  // payload keys are all we have; with one, only fields whose value actually moved
  // qualify -- otherwise re-saving an untouched form pops the dialog.
  const equalFields = Intersection(dialogFieldKeys, Object.keys(change)).filter(
    (field) => !resource || isFieldValueChanged(field, change, resource)
  )

  const fieldsMeetsQualificationCriteria = equalFields.every((field) => {
    // Check if the field is available in the qualified fields
    if (qualifiedDialogFieldsToUse[field] && qualifiedDialogFieldsToUse[field].length) {
      const isFieldAvailable =
        field in vueXKeys
          ? isQualifiedFieldAvailable(moduleStatus.value || [], qualifiedDialogFieldsToUse[field])
          : true

      if (isFieldAvailable) {
        return qualifiedDialogFieldsToUse[field].indexOf(change[field]) >= 0
      }
      return true
    }
    return true
  })

  if (equalFields.length && fieldsMeetsQualificationCriteria) {
    return true
  }

  return false
}

/**
 * Opens the confirm dialog when the change qualifies a dialog rule. Callers also run this after a
 * required note is submitted, so a field needing both a note and a dialog shows both.
 */
const showIfQualified = (change, fields, qualifiedFields, resource) => {
  const qualified = checkIsDialogRulesQualifide(change, fields, qualifiedFields, resource)
  if (qualified) handleShow()
  return qualified
}

// Expose methods for parent component access
defineExpose({
  handleShow,
  handleHide,
  handleCheckUpdatedFieldAvailableInDialogField,
  isQualifiedFieldAvailable,
  checkIsDialogRulesQualifide,
  showIfQualified,
})
</script>
