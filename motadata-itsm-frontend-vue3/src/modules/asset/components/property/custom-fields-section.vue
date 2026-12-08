<template>
  <!-- CustomFieldTab itself is untouched; this only owns the working copy and
       the field selection it needs, which used to live in property-container. -->
  <CustomFieldTab
    v-if="totalCustomFields.length"
    ref="tabRef"
    :asset="workingAsset"
    :disabled="disabled"
    :is-approval="isApproval"
    :module-name="moduleName"
    :custom-fields-for-all="visibleForAll"
    :selected-asset-types="selectedAssetTypes"
    :custom-field-for-asset-type="visibleByType"
    :asset-type-id="assetTypeId"
    :update-api="updateApi"
    :bordered="bordered"
    :with-actions="withActions"
    @change="handleFieldValueChange"
    @edit-property-tab="emit('edit-property-tab')"
  />
  <!-- No empty state: hosts already hide this when hasFields is false, and in the
       edit modal a "No Data" under Name/Description reads as an error. -->
</template>

<script setup>
import { computed, ref, toRef, watch } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import {
  filterFieldsByTitle,
  filterFieldsByValueFilter,
  countLeafFields,
  applyCustomFieldPin,
  hasChangedValues,
  getFieldIds,
} from '@data/form'
import { useAssetCustomFields } from '@modules/asset/composables/useAssetCustomFields'
import { useCustomFieldPin } from '@/composables/useCustomFieldPin'
import CustomFieldTab from './custom-field-tab.vue'

defineOptions({ name: 'CustomFieldsSection' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  updateApi: { type: Function, required: true },
  disabled: { type: Boolean, default: false },
  isApproval: { type: Boolean, default: false },
  bordered: { type: Boolean, default: true },
  // See CustomFieldTab: off when the host owns Update and drives submit().
  withActions: { type: Boolean, default: true },
  // Free-text filter over field titles. A RENDER filter only — submit still
  // reads the working copy, so a field a search hid keeps its value.
  searchQuery: { type: String, default: '' },
  // Sidebar field filter (useFieldFilter): 'all' | 'empty' | 'filled' | 'required'.
  fieldFilter: { type: String, default: 'all' },
})

const emit = defineEmits(['edit-property-tab'])

// CustomFieldTab edits fieldValueDetails in place before submitting, so it
// needs a mutable copy rather than the parent's resource.
const workingAsset = ref(CloneDeep(props.resource))
workingAsset.value.fieldValueDetails = workingAsset.value.fieldValueDetails || {}

const {
  assetTypeId,
  selectedAssetTypes,
  customFieldsForAll,
  availableCustomFieldForAssetType,
  totalCustomFields,
} = useAssetCustomFields(workingAsset, toRef(props, 'moduleName'))

const tabRef = ref(null)
const customFieldPin = useCustomFieldPin()

// Search, then the value filter, then the pin split — all render-only.
const visible = (fields) =>
  applyCustomFieldPin(
    filterFieldsByValueFilter(
      filterFieldsByTitle(fields, props.searchQuery),
      props.fieldFilter,
      workingAsset.value
    ),
    customFieldPin
  )
const visibleForAll = computed(() => visible(customFieldsForAll.value))
// Same shape as the source ({ [assetTypeId]: fields[] }), so CustomFieldTab's
// per-type loop is untouched.
const visibleByType = computed(() =>
  Object.fromEntries(
    Object.entries(availableCustomFieldForAssetType.value).map(([k, v]) => [k, visible(v)])
  )
)

const countFields = (forAll, byType) =>
  countLeafFields(forAll) + Object.values(byType).reduce((n, v) => n + countLeafFields(v), 0)

function handleFieldValueChange(c) {
  workingAsset.value = {
    ...workingAsset.value,
    ...c,
    fieldValueDetails: { ...(workingAsset.value.fieldValueDetails || {}), ...(c || {}) },
  }
}

// A save elsewhere (header edit drawer, form rules) replaces the resource —
// re-clone so the section shows the committed values, not the stale copy.
watch(
  () => props.resource,
  (next) => {
    workingAsset.value = CloneDeep(next)
    workingAsset.value.fieldValueDetails = workingAsset.value.fieldValueDetails || {}
  }
)

// Mirrors AdditionalInfo's surface, so a host (the sidebar's FieldsFormModal)
// can drive either form the same way.
const submit = () => tabRef.value?.submit?.()
const validate = () => tabRef.value?.validate?.()
const updating = computed(() => !!tabRef.value?.updating)
const hasFields = computed(() => totalCustomFields.value.length > 0)

// Field ids only: asset's change events also carry assetTypeId/id, which are not edits.
const dirty = computed(() =>
  hasChangedValues(
    workingAsset.value.fieldValueDetails,
    props.resource.fieldValueDetails,
    getFieldIds(totalCustomFields.value)
  )
)

const visibleFieldCount = computed(() => countFields(visibleForAll.value, visibleByType.value))
const totalFieldCount = computed(() =>
  countFields(customFieldsForAll.value, availableCustomFieldForAssetType.value)
)

defineExpose({
  submit,
  validate,
  updating,
  hasFields,
  dirty,
  visibleFieldCount,
  totalFieldCount,
})
</script>
