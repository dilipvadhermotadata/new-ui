<script setup>
import { ref, reactive, watch, defineProps, provide, toRef } from 'vue'
import Uniq from 'lodash/uniq'
import IntersectionWith from 'lodash/intersectionWith'
import IsEqual from 'lodash/isEqual'
import {
  getSuggestedFieldValueApi,
  smartSuggestionsApi,
} from '@/modules/smart-suggestion/smart-suggestions-api'
import constants from '@/constants'
import { usePreferenceComputed } from '@/state/preference'
import { useLicenseComputed } from '@/state/license'

// Define props
const props = defineProps({
  resourceList: { type: Array, required: true },
  moduleName: { type: String, required: true },
  checkListingColumnsCondition: { type: Boolean, default: false },
})

// Constants
const allowedModules = [constants.REQUEST]
const fieldMap = {
  category: 'categoryId',
  technician_group: 'groupId',
}

const preferenceComputed = usePreferenceComputed()
const licenseComputed = useLicenseComputed()

// Get reactive references
const defaultListingColumns = toRef(preferenceComputed, 'defaultListingColumns')
const aiEnabled = toRef(licenseComputed, 'aiEnabled')

// Reactive state
const suggestedFieldValues = ref([])
const smartSuggestionEnabledFields = ref([])

// Methods
async function getsuggestedFieldValues() {
  try {
    const aiEnabledValue = aiEnabled?.value ?? false
    if (!aiEnabledValue) return
    if (!allowedModules.includes(props.moduleName)) return

    // Get default listing columns
    const listingColumns =
      typeof defaultListingColumns?.value === 'function'
        ? defaultListingColumns.value(props.moduleName)
        : []

    const isAvailable = IntersectionWith(
      smartSuggestionEnabledFields.value,
      listingColumns,
      IsEqual
    )
    const isQualified = props.checkListingColumnsCondition ? isAvailable.length : true

    if (isQualified) {
      const resourceIds = []
      smartSuggestionEnabledFields.value.forEach((field) => {
        props.resourceList.forEach((resource) => {
          if (!resource[field] && resource.id) {
            resourceIds.push(resource.id)
          }
        })
      })
      const ids = Uniq(resourceIds).filter((id) => id != null)
      if (ids.length > 0) {
        const data = await getSuggestedFieldValueApi(props.moduleName, ids)
        suggestedFieldValues.value = data || []
      }
    }
  } catch (error) {
    console.error('Error getting suggested field values:', error)
    suggestedFieldValues.value = []
  }
}

async function getSuggestions() {
  try {
    const aiEnabledValue = aiEnabled?.value ?? false
    if (!aiEnabledValue) return
    if (!allowedModules.includes(props.moduleName)) return

    const data = await smartSuggestionsApi(props.moduleName)
    if (data?.fields) {
      smartSuggestionEnabledFields.value = data.fields.map((f) => fieldMap[f] || f)
    }
  } catch (error) {
    console.error('Error getting suggestions:', error)
    smartSuggestionEnabledFields.value = []
  }
}

// Fix 1: Provide as reactive object with getter so consumers can access
// properties directly without .value (computed ref requires .value in script)
const suggestedFieldValuesContext = reactive({
  name: 'suggestedFieldValue',
  getsuggestedFieldValues,
  get suggestedFieldValues() {
    return suggestedFieldValues.value
  },
})

provide('suggestedFieldValuesContext', suggestedFieldValuesContext)

// Fix 2: Watch aiEnabled — fetch config when license loads (may not be ready at mount)
watch(aiEnabled, (newVal) => {
  if (newVal) {
    getSuggestions()
  }
}, { immediate: true })

// Watch resourceList and enabled fields — fetch predictions when either changes
watch(
  [() => props.resourceList, smartSuggestionEnabledFields],
  () => {
    if (props.resourceList?.length > 0 && smartSuggestionEnabledFields.value.length > 0) {
      getsuggestedFieldValues()
    }
  },
  { immediate: true }
)

</script>

<template>
  <slot />
</template>
